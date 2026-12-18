import json
import os
import re
from pathlib import Path
import openpyxl

XLSX_PATH = Path(r"z:\ACHADOS DE FISCALIZAÇÃO\AUTOMAÇÃO CORREÇÕES\Análise_NC_Padrão_CTR_AF_PS_19nov26.xlsx")
ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT_DIR / "data" / "catalog-base.json"

GROUPS = [
    {
        "id": "estrutura-fisica",
        "name": "Estrutura Física",
        "description": "Coberturas, fachadas, pisos, muros, mobiliário, jardins e áreas construídas.",
        "icon": "Building2",
        "color": "amber"
    },
    {
        "id": "acessibilidade",
        "name": "Acessibilidade",
        "description": "Rampas, piso tátil, banheiros acessíveis, elevadores, vagas e circulação inclusiva.",
        "icon": "Accessibility",
        "color": "sky"
    },
    {
        "id": "sistemas-tecnicos",
        "name": "Sistemas Técnicos",
        "description": "Elétrica, iluminação, CFTV, painéis eletrônicos, som, climatização e redes.",
        "icon": "Cpu",
        "color": "violet"
    },
    {
        "id": "saneamento",
        "name": "Saneamento",
        "description": "Água potável, caixa d'água, sanitários, esgoto, drenagem pluvial e coleta de resíduos.",
        "icon": "Droplets",
        "color": "teal"
    },
    {
        "id": "seguranca-operacional",
        "name": "Segurança Operacional",
        "description": "Combate a incêndio, rotas de fuga, controle de tráfego, SPDA e proteção dos usuários.",
        "icon": "ShieldAlert",
        "color": "rose"
    },
    {
        "id": "outros",
        "name": "Outros",
        "description": "Serviços de apoio ao passageiro, alimentação, atendimento e gestão administrativa.",
        "icon": "Layers",
        "color": "slate"
    }
]

# Mapeamento rico por linha da aba NCP (linhas 2 a 90 -> 89 NCs)
# Cada entrada define: (setor_terminal, descricao_cena_observada)
SCENE_BY_ROW = {
    2: (
        "Subestação e Área Externa",
        "Na área externa próxima ao bloco técnico do terminal, o fiscal solicita o documento atualizado que atesta a inspeção do sistema de para-raios e descargas atmosféricas, mas a pasta de conformidade está vazia."
    ),
    3: (
        "Administração e Segurança",
        "No posto de controle do terminal rodoviário, o quadro de documentos obrigatórios apresenta o certificado de vistoria dos bombeiros vencido há meses, sem protocolo de renovação vigente."
    ),
    4: (
        "Plataformas de Embarque",
        "Durante o teste de campo próximo à plataforma central, o abrigo de combate a incêndio é aberto e verifica-se que a tubulação do hidrante não possui pressão de água suficiente na linha."
    ),
    5: (
        "Plataformas de Embarque",
        "Ao inspecionar a caixa vermelha de hidrante junto à área de embarque, a mangueira aparece rasgada nas dobras e sem o bico esguicho acoplado."
    ),
    6: (
        "Corredores e Plataformas",
        "Preso ao pilar de uma das plataformas de ônibus, o extintor de incêndio está com o prazo de recarga vencido no selo e o ponteiro do manômetro na faixa vermelha."
    ),
    7: (
        "Sala Técnica e Painéis",
        "Ao lado do quadro elétrico principal do terminal, foi instalado um extintor de água pressurizada em vez de equipamento indicado para risco elétrico."
    ),
    8: (
        "Corredores de Circulação",
        "Um extintor do saguão foi fixado alto demais na parede, sem placa de sinalização superior e com uma lixeira bloqueando o acesso direto."
    ),
    9: (
        "Saguão Central",
        "Ao acionar o teste na central de alarme de emergência do terminal, a sirene não emite som e os sinalizadores visuais permanecem apagados."
    ),
    10: (
        "Áreas Técnicas e Depósitos",
        "No teto da sala técnica e do almoxarifado do terminal, há pontos previstos para sensores de fumaça apenas com a fiação solta e nenhum detector instalado."
    ),
    11: (
        "Saguão e Saídas",
        "No corredor principal de saída do terminal, não há setas fotoluminescentes visíveis indicando o caminho seguro até a saída de emergência."
    ),
    12: (
        "Corredores Internos",
        "As placas de saída e orientação de emergência instaladas no terminal têm tamanho reduzido, cores desbotadas e não seguem o padrão visual normativo."
    ),
    13: (
        "Cobertura das Plataformas",
        "Olhando para o alto da cobertura metálica sobre as baias dos ônibus, diversas treliças e vigas de aço apresentam manchas avançadas de ferrugem e descascamento."
    ),
    14: (
        "Cobertura das Plataformas",
        "Uma fileira de telhas na cobertura da plataforma 2 exibe uma grande rachadura longitudinal e um canto quebrado permitindo a entrada de luz e chuva."
    ),
    15: (
        "Cobertura Principal",
        "A cobertura translúcida do terminal apresenta furos e fissuras causados pelo desgaste do tempo, gotejando sobre a área de espera em dias de chuva."
    ),
    16: (
        "Cobertura das Plataformas",
        "Na borda do telhado próximo ao acesso dos passageiros, duas chapas de acabamento da cobertura estão parcialmente soltas, balançando com o vento."
    ),
    17: (
        "Saguão Interno",
        "O forro interno da sala de espera apresenta grandes manchas escuras de umidade e água pingando no piso durante o período chuvoso."
    ),
    18: (
        "Saguão Interno",
        "A laje do teto da área interna exibe trincas extensas atravessando a superfície de concreto acima da área de circulação."
    ),
    19: (
        "Saguão e Bilheterias",
        "No interior do prédio administrativo e das bilheterias, a tinta do teto está descascando em vários pontos, deixando o reboco aparente."
    ),
    20: (
        "Pátio e Entorno",
        "Nos fundos do terminal, próximo ao estacionamento operacional, há sacos de cimento endurecido, tijolos quebrados e restos de reforma acumulados no chão."
    ),
    21: (
        "Plataformas e Entorno",
        "As lixeiras do terminal estão transbordando e há sacos de lixo rasgados acumulados ao lado dos contêineres sem recolhimento regular."
    ),
    22: (
        "Área de Resíduos",
        "O depósito externo de lixo do terminal funciona sobre terra batida, sem piso lavável e sem cobertura ou tampa nos recipientes."
    ),
    23: (
        "Fachada Principal",
        "A parede externa da entrada principal do terminal está com a pintura fortemente desbotada, manchas de sujeira e partes do revestimento se soltando."
    ),
    24: (
        "Fachada Principal",
        "Na fachada envidraçada da entrada do terminal, uma das folhas de vidro está trincada e suja, comprometendo a aparência e a vedação."
    ),
    25: (
        "Fachada e Pilares",
        "Os pilares externos da fachada apresentam marcas contínuas de infiltração de água da chuva escorrendo pela base e estufando o acabamento."
    ),
    26: (
        "Corredores Internos",
        "Nas paredes internas próximas às bilheterias e corredores, a pintura apresenta desgaste intenso, riscos e manchas na altura dos passageiros."
    ),
    27: (
        "Saguão e Plataformas",
        "O piso cerâmico da área de circulação está bastante gasto pelo fluxo de passageiros, com peças foscas, lascadas e rejunte deteriorado."
    ),
    28: (
        "Pátio e Acessos",
        "No pavimento da área de circulação externa, há buracos abertos e desníveis acentuados que dificultam o caminhar dos usuários."
    ),
    29: (
        "Pista de Ônibus",
        "Na pista de rolamento das baias, o asfalto apresenta afundamentos visíveis nas trilhas das rodas dos ônibus e pedras soltas se desagregando."
    ),
    30: (
        "Plataformas de Embarque",
        "Ao longo da plataforma de embarque, o piso de concreto mostra longas fissuras e rachaduras abertas próximo ao meio-fio."
    ),
    31: (
        "Jardins e Áreas Comuns",
        "Nos canteiros externos e próximo à área de alimentação, foram avistados ninhos de pombos e rastros de roedores e baratas."
    ),
    32: (
        "Jardins e Perímetro",
        "Os canteiros e gramados ao redor do terminal estão com mato muito alto, encobrindo placas baixas e invadindo a calçada."
    ),
    33: (
        "Paredes e Pilares",
        "Diversas placas de revestimento cerâmico na parede lateral do saguão estão descolando e algumas já caíram no chão."
    ),
    34: (
        "Pilares e Vigas",
        "Os pilares e paredes de passagem dos passageiros exibem revestimento quebrado nos cantos e desgaste acentuado pelo impacto constante."
    ),
    35: (
        "Estrutura de Concreto",
        "Na base de um pilar estrutural da plataforma, o concreto se rompeu deixando as barras de aço enferrujadas totalmente à mostra."
    ),
    36: (
        "Escadas e Passarelas",
        "Os corrimãos metálicos e guarda-corpos da escada de acesso estão com ferrugem visível e pontos ásperos ao toque."
    ),
    37: (
        "Saguão Interno",
        "Os painéis internos de vidro que separam a sala de espera das plataformas estão cobertos por poeira, marcas de mãos e manchas opacas."
    ),
    38: (
        "Acessos Internos",
        "Uma porta interna da área operacional está com a dobradiça solta e a grade metálica adjacente encontra-se empenada."
    ),
    39: (
        "Área Externa e Pátio",
        "Ao anoitecer no acesso externo do terminal, vários postes estão apagados deixando a calçada e o pátio em penumbra."
    ),
    40: (
        "Sala de Espera",
        "Na área de descanso dos passageiros, um conjunto de longarinas está com assentos quebrados e outro banco apresenta pés soltos."
    ),
    41: (
        "Perímetro Externo",
        "O gradil metálico que cerca o perímetro do terminal está encardido, com partes amassadas e tinta descascando."
    ),
    42: (
        "Pátio e Plataformas",
        "Mesmo após o fim da chuva, grandes poças de água permanecem acumuladas na calçada e próximo à entrada das plataformas, obrigando os passageiros a desviar."
    ),
    43: (
        "Área Técnica Externa",
        "Na inspeção dos postes e quadros externos, nota-se que os cabos de aterramento estão desconectados da haste ou inexistentes."
    ),
    44: (
        "Sanitários",
        "Dentro do banheiro público do terminal, uma cabine está interditada com válvula quebrada e torneira arrancada da pia."
    ),
    45: (
        "Sanitários",
        "Os sanitários apresentam piso molhado e sujo, além de falta total de água nas descargas e nas torneiras das pias."
    ),
    46: (
        "Sanitário Acessível",
        "O banheiro destinado a pessoas com deficiência não possui barras de apoio laterais nem espaço suficiente para giro de cadeira de rodas, e o vaso está em altura inadequada."
    ),
    47: (
        "Sanitários",
        "Nos lavatórios do banheiro masculino e feminino, os dispensadores de sabonete líquido e os suportes de papel toalha estão completamente vazios e o local precisa de limpeza."
    ),
    48: (
        "Sanitários",
        "O espelho fixado acima das pias do sanitário apresenta bordas escuras e manchas extensas de oxidação que distorcem o reflexo."
    ),
    49: (
        "Acessos Externos",
        "A borda do meio-fio na área de travessia e embarque externo está sem faixa amarela de destaque, dificultando perceber o degrau."
    ),
    50: (
        "Acessos Externos",
        "Na via de entrada dos ônibus e carros próxima ao terminal, os pedestres atravessam sem faixa pintada no asfalto nem placas de alerta ou lombadas."
    ),
    51: (
        "Estacionamento",
        "A área externa de estacionamento do terminal está com as faixas das vagas apagadas e carros parados fora de alinhamento."
    ),
    52: (
        "Acessos e Rampas",
        "A rampa de acesso para cadeirantes na entrada lateral é visivelmente íngreme demais e sem patamares adequados de descanso."
    ),
    53: (
        "Plataformas e Saguão",
        "O trajeto da entrada até as bilheterias e plataformas não possui piso tátil direcional e de alerta contínuo para orientação de pessoas com deficiência visual."
    ),
    54: (
        "Estacionamento",
        "No estacionamento do terminal, não há vagas demarcadas com o símbolo internacional de acesso nem largura extra para embarque de cadeirantes."
    ),
    55: (
        "Sala de Espera",
        "A sala de embarque fechada está abafada e quente, sem aparelhos de ar-condicionado funcionando ou ventilação mecânica suficiente."
    ),
    56: (
        "Sala de Espera",
        "Ao abrir a tampa frontal do aparelho de ar-condicionado da sala de espera, os filtros estão cobertos por uma espessa camada de poeira."
    ),
    57: (
        "Saguão e Corredores",
        "Uma placa fixa de direcionamento de linhas no saguão exibe rotas antigas, com letras desbotadas e trechos ilegíveis."
    ),
    58: (
        "Saguão Central",
        "O painel luminoso eletrônico de partidas acima das catracas está com metade dos LEDs apagados e falhas na exibição do texto."
    ),
    59: (
        "Bilheterias e Plataformas",
        "No quadro de horários de ônibus, faltam tabelas de diversas linhas e os horários impressos divergem das partidas reais."
    ),
    60: (
        "Plataformas de Embarque",
        "As placas com os números das plataformas de embarque estão apagadas ou faltando em algumas baias, confundindo os passageiros."
    ),
    61: (
        "Pátio e Circulação",
        "As setas pintadas no chão e as placas verticais de sentido de tráfego estão insuficientes ou apagadas ao longo da pista interna."
    ),
    62: (
        "Pátio de Ônibus",
        "Diversos ônibus estacionados em fila dupla fora das baias bloqueiam parcialmente a passagem de outros veículos e pedestres."
    ),
    63: (
        "Plataformas de Embarque",
        "As cancelas ou catracas de acesso à plataforma estão abertas sem operador ou controle eletrônico, permitindo circulação livre na pista."
    ),
    64: (
        "Circulação Vertical",
        "O elevador de acesso ao mezanino está com a porta bloqueada por cavalete e placa de 'fora de serviço' sem previsão de reparo."
    ),
    65: (
        "Área Externa / Reservatório",
        "No topo da casa de máquinas externa, o reservatório de água do terminal aparece com a tampa entreaberta e acúmulo de sujeira ao redor."
    ),
    66: (
        "Corredores Internos",
        "Durante simulação de queda de energia, as luminárias de emergência instaladas nas paredes permanecem apagadas ou iluminam por poucos segundos."
    ),
    67: (
        "Sala Técnica / Corredores",
        "Um quadro de disjuntores instalado em área de circulação está sem tampa interna de proteção, deixando barramentos e fios energizados expostos."
    ),
    68: (
        "Área Operacional",
        "A porta metálica de um painel elétrico no corredor está destrancada e aberta, e nenhum disjuntor possui etiqueta identificando o circuito."
    ),
    69: (
        "Plataformas e Quiosques",
        "Próximo aos quiosques, há fios elétricos desencapados, emendas com fita isolante improvisada e extensões penduradas no teto."
    ),
    70: (
        "Plataformas e Salas",
        "No período noturno, a plataforma 4 e o corredor de embarque apresentam trechos escuros com nível de iluminação muito abaixo do conforto visual."
    ),
    71: (
        "Sanitários e Rampas",
        "Em cima da rampa de acesso e dentro de um dos banheiros, as luminárias do teto estão queimadas e piscando."
    ),
    72: (
        "Escadas e Saídas",
        "Na escada interna e no corredor dos fundos, não há nenhuma luminária autônoma de emergência instalada nas paredes."
    ),
    73: (
        "Área Externa / Esgoto",
        "As caixas de passagem e tubulações externas de esgoto apresentam entupimento recorrente e falta de limpeza preventiva."
    ),
    74: (
        "Sanitários",
        "Ao entrar no bloco de sanitários, sente-se um odor forte e persistente de esgoto vindo dos ralos mesmo após a limpeza superficial."
    ),
    75: (
        "Pátio Externo",
        "Próximo aos fundos do terminal, água turva com odor de esgoto escorre a céu aberto para a galeria externa."
    ),
    76: (
        "Saguão Central",
        "O monitor informativo exibe apenas imagem congelada sem áudio dos avisos, enquanto outro telão tem som mas a tela está preta."
    ),
    77: (
        "Saguão Central",
        "Os principais painéis digitais de informação ao passageiro estão completamente desligados e com tela apagada."
    ),
    78: (
        "Pátio e Acessos Laterais",
        "O corredor lateral de acesso e os fundos do terminal não possuem nenhuma câmera de monitoramento instalada no campo visual."
    ),
    79: (
        "Centro de Controle (CCO)",
        "Na tela do monitoramento por câmeras, duas câmeras apontam para uma parede, uma está sem sinal e o gravador não armazena imagens."
    ),
    80: (
        "Área Operacional / TI",
        "Em um corredor acessível ao público, o roteador e os cabos de rede estão pendurados na parede fora de rack fechado."
    ),
    81: (
        "Plataformas e Saguão",
        "Os alto-falantes do sistema de sonorização do terminal estão mudos ou com chiado que torna incompreensível qualquer anúncio de embarque."
    ),
    82: (
        "Saguão de Apoio",
        "A área destinada a guarda-volumes está fechada com cadeado em pleno horário comercial, sem atendimento ao usuário."
    ),
    83: (
        "Balcão de Informações",
        "Um passageiro procura recuperar uma mochila esquecida e é informado de que o terminal não mantém setor de achados e perdidos."
    ),
    84: (
        "Saguão Central",
        "O bebedouro próximo aos sanitários está com a torneira quebrada e sem jato de água, enquanto outro ponto previsto está vazio."
    ),
    85: (
        "Praça de Alimentação",
        "Na área de lanchonetes e conveniência, mesas invadem o corredor de circulação e há mercadorias expostas de forma desorganizada."
    ),
    86: (
        "Estacionamento e Espera",
        "Na área de espera e no estacionamento próximo à entrada, não há assentos nem vagas reservadas sinalizadas para idosos, gestantes e PCD."
    ),
    87: (
        "Administração do Terminal",
        "Durante a fiscalização em horário operacional, não há nenhum encarregado ou responsável da concessionária presente para responder pelo terminal."
    ),
    88: (
        "Administração do Terminal",
        "A administração não apresenta planilhas, ordens de serviço ou relatórios comprovando a execução das manutenções preventivas mensais."
    ),
    89: (
        "Administração / CCO",
        "O painel gerencial da concessionária não possui registros atualizados de indicadores operacionais (pontualidade, limpeza e ocorrências)."
    ),
    90: (
        "Pátio e Drenagem",
        "As grelhas dos bueiros e canaletas de água da chuva ao longo da pista estão entupidas por folhas, terra e lixo acumulado."
    ),
}


def clean_text(value) -> str:
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value).replace("\xa0", " ")).strip()


def slugify(text: str) -> str:
    text = text.lower()
    replacements = {
        "á": "a", "à": "a", "ã": "a", "â": "a",
        "é": "e", "ê": "e", "í": "i",
        "ó": "o", "ô": "o", "õ": "o",
        "ú": "u", "ç": "c"
    }
    for k, v in replacements.items():
        text = text.replace(k, v)
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text


def main():
    if not XLSX_PATH.exists():
        raise FileNotFoundError(f"Planilha não encontrada: {XLSX_PATH}")

    wb = openpyxl.load_workbook(XLSX_PATH, data_only=True)
    ws = wb["NCP"]

    ncs = []
    categories_map = {}
    subgroups_map = {}

    for row_idx in range(2, ws.max_row + 1):
        categoria = clean_text(ws.cell(row=row_idx, column=1).value)
        subgrupo = clean_text(ws.cell(row=row_idx, column=2).value)
        nc_text = clean_text(ws.cell(row=row_idx, column=3).value)
        if not categoria or not subgrupo or not nc_text:
            continue

        tipo = clean_text(ws.cell(row=row_idx, column=4).value)
        fundamento = clean_text(ws.cell(row=row_idx, column=5).value)
        referencia = clean_text(ws.cell(row=row_idx, column=6).value)
        prop_socicam = clean_text(ws.cell(row=row_idx, column=7).value)
        criticidade = clean_text(ws.cell(row=row_idx, column=8).value)
        prazo_rec = clean_text(ws.cell(row=row_idx, column=9).value)
        m_corretiva = clean_text(ws.cell(row=row_idx, column=10).value)
        m_preventiva = clean_text(ws.cell(row=row_idx, column=11).value)

        nc_num = len(ncs) + 1
        nc_id = f"NC-{nc_num:03d}"

        sector, scene_desc = SCENE_BY_ROW.get(
            row_idx,
            ("Setor Operacional", f"Durante a vistoria no terminal, observa-se a seguinte ocorrência: {nc_text}")
        )

        if categoria not in categories_map:
            categories_map[categoria] = {
                "id": slugify(categoria),
                "name": categoria,
                "originalNcCount": 0
            }
        categories_map[categoria]["originalNcCount"] += 1

        if subgrupo not in subgroups_map:
            subgroups_map[subgrupo] = {
                "id": slugify(subgrupo),
                "name": subgrupo,
                "originalCategory": categoria,
                "originalNcCount": 0
            }
        subgroups_map[subgrupo]["originalNcCount"] += 1

        ncs.append({
            "id": nc_id,
            "rowNumber": row_idx,
            "text": nc_text,
            "originalCategory": categoria,
            "originalSubgroup": subgrupo,
            "sector": sector,
            "sceneDescription": scene_desc,
            "imagePath": f"/images/nc/{nc_id.lower()}.jpg",
            "metadata": {
                "tipo": tipo,
                "fundamento": fundamento,
                "referencia": referencia,
                "propSocicam": prop_socicam,
                "criticidade": criticidade or "Não informada",
                "prazoRecomendadoDias": prazo_rec,
                "manutencaoCorretivaDias": m_corretiva,
                "manutencaoPreventiva": m_preventiva
            }
        })

    catalog = {
        "version": 1,
        "sourceSheet": "NCP",
        "totalNcs": len(ncs),
        "totalCategories": len(categories_map),
        "totalSubgroups": len(subgroups_map),
        "groups": GROUPS,
        "categories": list(categories_map.values()),
        "subgroups": list(subgroups_map.values()),
        "ncs": ncs
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)

    print(f"Gerado {OUT_PATH}: {len(ncs)} NCs, {len(subgroups_map)} subgrupos, {len(categories_map)} categorias, {len(GROUPS)} grupos.")


if __name__ == "__main__":
    main()
