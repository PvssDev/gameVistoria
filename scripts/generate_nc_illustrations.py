import json
import shutil
from pathlib import Path

BRAIN_DIR = Path(r"C:\Users\pedro.vsouza\.gemini\antigravity\brain\0fce0a6b-4fa9-4d91-ba59-ffb4ad09e44d")
ROOT_DIR = Path(__file__).resolve().parent.parent
PUBLIC_NC_DIR = ROOT_DIR / "public" / "images" / "nc"
CATALOG_PATH = ROOT_DIR / "data" / "catalog-base.json"

AI_GENERATED = {
    "NC-001": "nc_001_1797595386681.jpg",
    "NC-002": "nc_002_1797595537102.jpg",
    "NC-003": "nc_003_1797595555108.jpg",
    "NC-004": "nc_004_1797595573917.jpg",
    "NC-005": "nc_005_1797595595691.jpg",
    "NC-013": "nc_013_corrugated_roof_crack_1797595537005.jpg",
    "NC-014": "nc_014_polycarbonate_canopy_holes_1797595553338.jpg",
    "NC-015": "nc_015_loose_roof_flashing_1797595571005.jpg",
    "NC-016": "nc_016_drop_ceiling_water_stains_1797595592618.jpg",
    "NC-024": "nc_024_infiltration_columns_1797595542165.jpg",
    "NC-025": "nc_025_scuffed_corridor_walls_1797595559245.jpg",
    "NC-026": "nc_026_worn_floor_tiles_1797595577739.jpg",
    "NC-035": "nc_035_corroded_handrails_1797595547724.jpg",
    "NC-036": "nc_036_dirty_glass_partition_1797595562569.jpg",
}


def scene_bg(theme: str) -> str:
    if theme == "night":
        return """
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0b1324"/>
            <stop offset="65%" stop-color="#17243d"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
        </defs>
        <rect width="800" height="450" fill="url(#sky)"/>
        <circle cx="690" cy="70" r="24" fill="#e2e8f0" opacity="0.2"/>
        <rect x="0" y="295" width="800" height="155" fill="#1e2530"/>
        <rect x="0" y="295" width="800" height="10" fill="#475569"/>
        """
    if theme == "interior":
        return """
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#94a3b8"/>
          </linearGradient>
        </defs>
        <rect width="800" height="450" fill="url(#wall)"/>
        <polygon points="0,0 800,0 740,75 60,75" fill="#e2e8f0"/>
        <rect x="0" y="310" width="800" height="140" fill="#64748b"/>
        <g stroke="#475569" stroke-width="1.5" opacity="0.35">
          <line x1="0" y1="345" x2="800" y2="345"/>
          <line x1="0" y1="385" x2="800" y2="385"/>
          <line x1="120" y1="310" x2="70" y2="450"/>
          <line x1="260" y1="310" x2="225" y2="450"/>
          <line x1="400" y1="310" x2="400" y2="450"/>
          <line x1="540" y1="310" x2="575" y2="450"/>
          <line x1="680" y1="310" x2="730" y2="450"/>
        </g>
        """
    if theme == "restroom":
        return """
        <rect width="800" height="450" fill="#dbe4ee"/>
        <g stroke="#b6c6d6" stroke-width="1.5">
          <line x1="0" y1="80" x2="800" y2="80"/><line x1="0" y1="160" x2="800" y2="160"/>
          <line x1="0" y1="240" x2="800" y2="240"/><line x1="100" y1="0" x2="100" y2="310"/>
          <line x1="200" y1="0" x2="200" y2="310"/><line x1="300" y1="0" x2="300" y2="310"/>
          <line x1="400" y1="0" x2="400" y2="310"/><line x1="500" y1="0" x2="500" y2="310"/>
          <line x1="600" y1="0" x2="600" y2="310"/><line x1="700" y1="0" x2="700" y2="310"/>
        </g>
        <rect x="0" y="310" width="800" height="140" fill="#94a3b8"/>
        <rect x="40" y="80" width="180" height="230" rx="4" fill="#64748b"/>
        <rect x="52" y="92" width="156" height="218" fill="#475569"/>
        """
    if theme == "technical":
        return """
        <rect width="800" height="450" fill="#334155"/>
        <rect x="0" y="0" width="800" height="65" fill="#1e293b"/>
        <rect x="0" y="315" width="800" height="135" fill="#475569"/>
        <line x1="0" y1="45" x2="800" y2="45" stroke="#64748b" stroke-width="6"/>
        <line x1="0" y1="56" x2="800" y2="56" stroke="#94a3b8" stroke-width="3"/>
        """
    # exterior / platform default (warm golden hour terminal)
    return """
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#60a5fa"/>
        <stop offset="65%" stop-color="#bae6fd"/>
        <stop offset="100%" stop-color="#fef3c7"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#sky)"/>
    <rect x="0" y="255" width="800" height="60" fill="#94a3b8"/>
    <rect x="0" y="315" width="800" height="135" fill="#475569"/>
    <rect x="0" y="310" width="800" height="10" fill="#facc15"/>
    <!-- Terminal canopy silhouette -->
    <polygon points="30,115 770,115 740,145 60,145" fill="#334155"/>
    <rect x="110" y="145" width="22" height="165" fill="#64748b"/>
    <rect x="668" y="145" width="22" height="165" fill="#64748b"/>
    <!-- Background bus -->
    <rect x="470" y="205" width="250" height="92" rx="14" fill="#e2e8f0" stroke="#334155" stroke-width="3"/>
    <rect x="485" y="220" width="52" height="32" rx="4" fill="#38bdf8"/>
    <rect x="545" y="220" width="52" height="32" rx="4" fill="#38bdf8"/>
    <rect x="605" y="220" width="52" height="32" rx="4" fill="#38bdf8"/>
    <rect x="665" y="220" width="42" height="32" rx="4" fill="#1e293b"/>
    <circle cx="525" cy="297" r="18" fill="#1e293b"/>
    <circle cx="665" cy="297" r="18" fill="#1e293b"/>
    """


def inspector_badge() -> str:
    return """
    <g transform="translate(36, 200)">
      <ellipse cx="42" cy="185" rx="34" ry="8" fill="#0f172a" opacity="0.25"/>
      <rect x="24" y="112" width="16" height="70" rx="5" fill="#1e293b"/>
      <rect x="44" y="112" width="16" height="70" rx="5" fill="#1e293b"/>
      <rect x="18" y="54" width="48" height="62" rx="10" fill="#2563eb"/>
      <rect x="22" y="58" width="40" height="54" rx="6" fill="#a3e635"/>
      <rect x="22" y="74" width="40" height="7" fill="#e2e8f0"/>
      <rect x="22" y="92" width="40" height="7" fill="#e2e8f0"/>
      <circle cx="42" cy="34" r="17" fill="#eab38f"/>
      <path d="M23,30 Q42,8 61,30 Z" fill="#facc15"/>
      <rect x="20" y="28" width="46" height="5" rx="2" fill="#eab308"/>
      <rect x="54" y="78" width="26" height="32" rx="2" fill="#1e3a8a" transform="rotate(-12 54 78)"/>
    </g>
    """


def build_defect_artwork(nc_id: str) -> tuple[str, str]:
    """Retorna (theme, svg_elements) específico para cada NC."""
    n = int(nc_id.split("-")[1])

    if n == 6:
        return "technical", """
        <rect x="330" y="110" width="150" height="190" rx="8" fill="#64748b" stroke="#1e293b" stroke-width="4"/>
        <polygon points="405,135 385,180 410,180 392,225 432,172 406,172" fill="#facc15"/>
        <g transform="translate(235, 165)">
          <rect x="0" y="20" width="46" height="105" rx="12" fill="#0284c7" stroke="#0f172a" stroke-width="3"/>
          <rect x="14" y="4" width="18" height="18" rx="3" fill="#0f172a"/>
          <path d="M32,26 Q55,35 50,75" fill="none" stroke="#0f172a" stroke-width="5"/>
          <path d="M8,58 Q23,40 38,58 Q23,78 8,58 Z" fill="#bae6fd" opacity="0.8"/>
        </g>
        <circle cx="298" cy="145" r="22" fill="#ef4444"/>
        <path d="M289,136 L307,154 M307,136 L289,154" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        """

    if n == 7:
        return "interior", """
        <rect x="340" y="55" width="44" height="96" rx="10" fill="#dc2626" stroke="#7f1d1d" stroke-width="3"/>
        <rect x="354" y="40" width="16" height="16" fill="#1e293b"/>
        <rect x="315" y="220" width="95" height="110" rx="6" fill="#475569" stroke="#1e293b" stroke-width="3"/>
        <ellipse cx="362" cy="220" rx="47" ry="10" fill="#334155"/>
        <path d="M362,160 L362,212" stroke="#f59e0b" stroke-width="4" stroke-dasharray="6,6"/>
        <circle cx="425" cy="105" r="20" fill="#f59e0b"/>
        <rect x="422" y="93" width="6" height="14" rx="2" fill="#fff"/>
        <circle cx="425" cy="115" r="3.5" fill="#fff"/>
        """

    if n == 8:
        return "interior", """
        <rect x="290" y="120" width="210" height="150" rx="10" fill="#cbd5e1" stroke="#334155" stroke-width="4"/>
        <rect x="312" y="142" width="110" height="65" rx="4" fill="#1e293b"/>
        <circle cx="458" cy="160" r="18" fill="#64748b" stroke="#334155" stroke-width="3"/>
        <circle cx="458" cy="215" r="14" fill="#991b1b" opacity="0.45"/>
        <path d="M510,95 L532,78 M515,112 L542,110" stroke="#94a3b8" stroke-width="4" stroke-dasharray="4,4"/>
        <circle cx="365" cy="175" r="18" fill="none" stroke="#ef4444" stroke-width="4"/>
        <line x1="352" y1="162" x2="378" y2="188" stroke="#ef4444" stroke-width="4"/>
        """

    if n == 9:
        return "technical", """
        <rect x="260" y="65" width="75" height="22" rx="4" fill="#1e293b"/>
        <rect x="470" y="65" width="75" height="22" rx="4" fill="#1e293b"/>
        <path d="M295,87 Q290,135 312,165" fill="none" stroke="#ef4444" stroke-width="4"/>
        <path d="M304,87 Q318,125 300,158" fill="none" stroke="#38bdf8" stroke-width="4"/>
        <path d="M505,87 Q495,140 520,175" fill="none" stroke="#facc15" stroke-width="4"/>
        <circle cx="298" cy="120" r="36" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6,6"/>
        <circle cx="508" cy="120" r="36" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6,6"/>
        """

    if n in (10, 11):
        return "interior", """
        <rect x="260" y="135" width="280" height="175" fill="#1e293b" opacity="0.25"/>
        <rect x="330" y="155" width="140" height="155" fill="#0f172a"/>
        <rect x="342" y="166" width="54" height="135" fill="#334155"/>
        <rect x="404" y="166" width="54" height="135" fill="#334155"/>
        <rect x="355" y="100" width="90" height="32" rx="4" fill="#166534" opacity="0.45" stroke="#475569" stroke-width="2" stroke-dasharray="5,4"/>
        <circle cx="400" cy="116" r="22" fill="none" stroke="#ef4444" stroke-width="4"/>
        <line x1="384" y1="100" x2="416" y2="132" stroke="#ef4444" stroke-width="4"/>
        """

    if n == 12:
        return "exterior", """
        <g stroke="#7c2d12" stroke-width="8">
          <line x1="80" y1="130" x2="720" y2="130"/>
          <line x1="80" y1="95" x2="720" y2="95"/>
          <line x1="120" y1="95" x2="180" y2="130"/>
          <line x1="180" y1="130" x2="240" y2="95"/>
          <line x1="240" y1="95" x2="300" y2="130"/>
          <line x1="300" y1="130" x2="360" y2="95"/>
          <line x1="360" y1="95" x2="420" y2="130"/>
          <line x1="420" y1="130" x2="480" y2="95"/>
          <line x1="480" y1="95" x2="540" y2="130"/>
        </g>
        <g fill="#c2410c" opacity="0.85">
          <ellipse cx="220" cy="114" rx="34" ry="12"/>
          <ellipse cx="360" cy="110" rx="45" ry="14"/>
          <ellipse cx="505" cy="116" rx="30" ry="11"/>
        </g>
        """

    if n in (17, 18):
        return "interior", """
        <path d="M160,15 L250,48 L340,34 L455,62 L580,28 L660,52" fill="none" stroke="#1e293b" stroke-width="5"/>
        <path d="M250,48 L275,70 M455,62 L430,82" fill="none" stroke="#334155" stroke-width="3"/>
        <polygon points="210,18 280,22 255,58 195,46" fill="#94a3b8"/>
        <polygon points="480,22 575,20 550,60 470,50" fill="#64748b"/>
        <polygon points="230,305 245,335 218,332" fill="#e2e8f0" opacity="0.7"/>
        """

    if n in (19, 20, 21):
        return "exterior", """
        <rect x="230" y="215" width="90" height="95" rx="6" fill="#334155"/>
        <rect x="340" y="220" width="90" height="90" rx="6" fill="#475569"/>
        <ellipse cx="275" cy="212" rx="48" ry="16" fill="#1e293b"/>
        <circle cx="245" cy="202" r="14" fill="#64748b"/>
        <circle cx="275" cy="196" r="16" fill="#94a3b8"/>
        <circle cx="305" cy="205" r="14" fill="#475569"/>
        <polygon points="455,310 510,248 560,275 615,255 655,310" fill="#9a3412"/>
        <rect x="495" y="280" width="38" height="18" fill="#dc2626" transform="rotate(-18 495 280)"/>
        <rect x="548" y="288" width="42" height="20" fill="#cbd5e1" transform="rotate(10 548 288)"/>
        """

    if n in (22, 23):
        return "exterior", """
        <rect x="170" y="135" width="270" height="175" fill="#cbd5e1" stroke="#475569" stroke-width="4"/>
        <rect x="195" y="158" width="105" height="135" fill="#7dd3fc" opacity="0.75" stroke="#334155" stroke-width="3"/>
        <rect x="315" y="158" width="105" height="135" fill="#7dd3fc" opacity="0.75" stroke="#334155" stroke-width="3"/>
        <path d="M210,170 L252,225 L235,255 L280,285 M252,225 L285,205" fill="none" stroke="#0f172a" stroke-width="3.5"/>
        <polygon points="340,260 390,235 415,285 355,290" fill="#94a3b8" opacity="0.8"/>
        """

    if n in (27, 28, 29):
        return "exterior", """
        <ellipse cx="320" cy="365" rx="68" ry="22" fill="#1e293b"/>
        <ellipse cx="320" cy="369" rx="54" ry="15" fill="#0f172a"/>
        <ellipse cx="525" cy="385" rx="75" ry="20" fill="#1e293b"/>
        <path d="M180,335 L250,350 L295,342 L380,375 L465,365" fill="none" stroke="#0f172a" stroke-width="4"/>
        <polygon points="150,380 185,368 195,392 162,398" fill="#64748b"/>
        """

    if n in (30, 31):
        return "exterior", """
        <rect x="180" y="255" width="460" height="58" rx="6" fill="#78350f"/>
        <path d="M200,260 Q220,165 245,260 Q265,150 290,260 Q315,175 340,260 Q365,145 395,260 Q425,170 450,260 Q480,155 510,260 Q540,175 565,260 Q595,160 620,260 Z" fill="#15803d"/>
        <path d="M215,260 Q245,180 275,260 Q330,175 370,260 Q440,185 485,260" fill="none" stroke="#22c55e" stroke-width="4"/>
        <circle cx="330" cy="185" r="9" fill="#94a3b8"/>
        <circle cx="342" cy="180" r="6" fill="#cbd5e1"/>
        <circle cx="520" cy="195" r="9" fill="#94a3b8"/>
        """

    if n in (32, 33, 34):
        return "interior", """
        <rect x="310" y="75" width="90" height="245" fill="#94a3b8" stroke="#475569" stroke-width="3"/>
        <polygon points="310,245 362,258 345,320 310,320" fill="#475569"/>
        <line x1="325" y1="252" x2="325" y2="318" stroke="#9a3412" stroke-width="5"/>
        <line x1="342" y1="260" x2="342" y2="318" stroke="#9a3412" stroke-width="5"/>
        <line x1="316" y1="280" x2="352" y2="280" stroke="#7c2d12" stroke-width="3"/>
        <polygon points="435,325 475,310 495,335 450,342" fill="#cbd5e1"/>
        <polygon points="510,330 545,322 558,342 522,346" fill="#cbd5e1"/>
        """

    if n in (37, 40):
        return "exterior", """
        <rect x="190" y="160" width="240" height="150" fill="none" stroke="#475569" stroke-width="6"/>
        <g stroke="#334155" stroke-width="4">
          <line x1="220" y1="160" x2="220" y2="310"/>
          <line x1="250" y1="160" x2="262" y2="310"/>
          <line x1="280" y1="160" x2="270" y2="310"/>
          <line x1="310" y1="160" x2="324" y2="310"/>
          <line x1="340" y1="160" x2="340" y2="310"/>
          <line x1="370" y1="160" x2="386" y2="310"/>
          <line x1="400" y1="160" x2="400" y2="310"/>
        </g>
        <path d="M190,225 Q310,245 430,220" fill="none" stroke="#7c2d12" stroke-width="5"/>
        """

    if n == 38:
        return "night", """
        <rect x="210" y="95" width="12" height="205" fill="#475569"/>
        <path d="M216,95 L268,95 L278,108 L216,108 Z" fill="#64748b"/>
        <rect x="520" y="95" width="12" height="205" fill="#475569"/>
        <path d="M526,95 L578,95 L588,108 L526,108 Z" fill="#64748b"/>
        <circle cx="268" cy="112" r="10" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
        <circle cx="578" cy="112" r="10" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
        <ellipse cx="380" cy="365" rx="220" ry="42" fill="#020617" opacity="0.6"/>
        """

    if n == 39:
        return "interior", """
        <rect x="200" y="255" width="380" height="14" rx="4" fill="#334155"/>
        <rect x="230" y="269" width="14" height="55" fill="#1e293b"/>
        <rect x="530" y="269" width="14" height="55" fill="#1e293b"/>
        <rect x="215" y="205" width="65" height="50" rx="8" fill="#0284c7"/>
        <rect x="305" y="218" width="65" height="38" rx="8" fill="#0284c7" transform="rotate(18 305 218)"/>
        <rect x="405" y="205" width="65" height="50" rx="8" fill="#0284c7"/>
        <rect x="495" y="295" width="65" height="40" rx="8" fill="#0369a1" transform="rotate(-14 495 295)"/>
        """

    if n == 41:
        return "exterior", """
        <ellipse cx="390" cy="368" rx="195" ry="34" fill="#0284c7" opacity="0.72"/>
        <ellipse cx="380" cy="365" rx="135" ry="20" fill="#38bdf8" opacity="0.55"/>
        <path d="M260,360 Q320,348 395,362 Q470,374 525,358" fill="none" stroke="#bae6fd" stroke-width="3"/>
        <path d="M180,30 L165,65 M240,45 L225,80 M560,35 L545,70 M610,50 L595,85" stroke="#93c5fd" stroke-width="2.5" opacity="0.7"/>
        """

    if n == 42:
        return "technical", """
        <rect x="330" y="95" width="22" height="225" fill="#64748b"/>
        <rect x="315" y="135" width="52" height="72" rx="4" fill="#94a3b8" stroke="#1e293b" stroke-width="3"/>
        <rect x="430" y="285" width="14" height="45" fill="#b45309"/>
        <path d="M342,207 Q360,260 395,245" fill="none" stroke="#d97706" stroke-width="5"/>
        <circle cx="412" cy="260" r="24" fill="none" stroke="#ef4444" stroke-width="4" stroke-dasharray="5,5"/>
        """

    if n in (43, 44, 45, 46, 47):
        if n == 45:
            return "restroom", """
            <rect x="310" y="195" width="68" height="85" rx="12" fill="#ffffff" stroke="#64748b" stroke-width="3"/>
            <ellipse cx="344" cy="195" rx="34" ry="12" fill="#e2e8f0" stroke="#64748b" stroke-width="3"/>
            <circle cx="520" cy="235" r="34" fill="none" stroke="#0284c7" stroke-width="6"/>
            <circle cx="520" cy="235" r="8" fill="#0284c7"/>
            <path d="M520,175 L520,210 L558,210 L570,248" fill="none" stroke="#0284c7" stroke-width="7" stroke-linecap="round"/>
            <rect x="275" y="155" width="145" height="6" rx="3" fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="6,5"/>
            <circle cx="430" cy="158" r="18" fill="#ef4444"/>
            <path d="M422,150 L438,166 M438,150 L422,166" stroke="#fff" stroke-width="4"/>
            """
        if n == 47:
            return "restroom", """
            <rect x="255" y="110" width="230" height="105" rx="6" fill="#94a3b8" stroke="#475569" stroke-width="4"/>
            <rect x="266" y="121" width="208" height="83" fill="#cbd5e1"/>
            <ellipse cx="320" cy="160" rx="34" ry="26" fill="#475569" opacity="0.65"/>
            <ellipse cx="425" cy="150" rx="28" ry="22" fill="#334155" opacity="0.55"/>
            <path d="M266,185 Q315,155 360,204 L266,204 Z" fill="#64748b" opacity="0.7"/>
            <rect x="260" y="235" width="220" height="22" rx="4" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>
            """
        return "restroom", """
        <rect x="275" y="190" width="180" height="24" rx="4" fill="#f8fafc" stroke="#64748b" stroke-width="3"/>
        <rect x="330" y="145" width="46" height="45" rx="4" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
        <rect x="505" y="135" width="60" height="80" rx="6" fill="#f8fafc" stroke="#64748b" stroke-width="3"/>
        <circle cx="535" cy="175" r="14" fill="none" stroke="#ef4444" stroke-width="4"/>
        <line x1="525" y1="165" x2="545" y2="185" stroke="#ef4444" stroke-width="4"/>
        <ellipse cx="360" cy="365" rx="115" ry="22" fill="#38bdf8" opacity="0.5"/>
        """

    if n in (48, 49, 50, 51, 52, 53):
        if n == 51:
            return "exterior", """
            <polygon points="180,320 340,210 385,210 385,320" fill="#cbd5e1" stroke="#334155" stroke-width="4"/>
            <line x1="180" y1="320" x2="340" y2="210" stroke="#ef4444" stroke-width="6"/>
            <path d="M235,320 A55,55 0 0,0 205,295" fill="none" stroke="#ef4444" stroke-width="4"/>
            <circle cx="485" cy="255" r="24" fill="#f59e0b"/>
            <rect x="482" y="241" width="6" height="16" fill="#fff"/>
            <circle cx="485" cy="266" r="3.5" fill="#fff"/>
            """
        if n == 52:
            return "interior", """
            <rect x="190" y="345" width="440" height="42" fill="#facc15" opacity="0.2" stroke="#facc15" stroke-width="3" stroke-dasharray="10,8"/>
            <circle cx="410" cy="365" r="24" fill="none" stroke="#ef4444" stroke-width="5"/>
            <line x1="393" y1="348" x2="427" y2="382" stroke="#ef4444" stroke-width="5"/>
            """
        return "exterior", """
        <rect x="150" y="330" width="520" height="80" fill="#334155"/>
        <rect x="200" y="345" width="70" height="14" fill="#94a3b8" opacity="0.25"/>
        <rect x="300" y="345" width="70" height="14" fill="#94a3b8" opacity="0.25"/>
        <rect x="400" y="345" width="70" height="14" fill="#94a3b8" opacity="0.25"/>
        <rect x="500" y="345" width="70" height="14" fill="#94a3b8" opacity="0.25"/>
        <circle cx="385" cy="365" r="26" fill="none" stroke="#ef4444" stroke-width="5"/>
        <line x1="367" y1="347" x2="403" y2="383" stroke="#ef4444" stroke-width="5"/>
        """

    if n in (54, 55):
        return "interior", """
        <rect x="255" y="100" width="260" height="72" rx="10" fill="#f8fafc" stroke="#475569" stroke-width="4"/>
        <rect x="272" y="138" width="226" height="22" fill="#475569"/>
        <path d="M285,120 Q340,108 420,124 Q465,132 492,116" fill="none" stroke="#78350f" stroke-width="6" opacity="0.7"/>
        <path d="M310,185 Q325,205 310,225 M375,185 Q390,205 375,225 M440,185 Q455,205 440,225" fill="none" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
        """

    if n in (56, 57, 58, 59):
        return "interior", """
        <rect x="230" y="95" width="330" height="145" rx="10" fill="#0f172a" stroke="#475569" stroke-width="6"/>
        <rect x="250" y="115" width="290" height="105" fill="#1e293b"/>
        <rect x="265" y="130" width="120" height="14" rx="2" fill="#f59e0b"/>
        <rect x="265" y="156" width="95" height="14" rx="2" fill="#f59e0b" opacity="0.45"/>
        <rect x="415" y="128" width="110" height="76" fill="#020617"/>
        <path d="M430,145 L510,188 M510,145 L430,188" stroke="#ef4444" stroke-width="5"/>
        """

    if n in (60, 61, 62):
        return "exterior", """
        <rect x="155" y="215" width="225" height="86" rx="12" fill="#fbbf24" stroke="#1e293b" stroke-width="3"/>
        <rect x="172" y="230" width="52" height="30" rx="4" fill="#1e293b"/>
        <rect x="232" y="230" width="52" height="30" rx="4" fill="#1e293b"/>
        <rect x="292" y="230" width="66" height="30" rx="4" fill="#1e293b"/>
        <circle cx="205" cy="301" r="17" fill="#0f172a"/>
        <circle cx="332" cy="301" r="17" fill="#0f172a"/>
        <rect x="360" y="230" width="14" height="80" fill="#dc2626"/>
        <rect x="360" y="236" width="95" height="12" rx="4" fill="#ef4444" transform="rotate(-24 360 236)"/>
        """

    if n == 63:
        return "interior", """
        <rect x="260" y="88" width="240" height="225" rx="6" fill="#64748b" stroke="#334155" stroke-width="4"/>
        <rect x="295" y="112" width="82" height="198" fill="#475569"/>
        <rect x="383" y="112" width="82" height="198" fill="#475569"/>
        <polygon points="220,315 245,255 275,255 295,315" fill="#f97316"/>
        <rect x="235" y="275" width="46" height="8" fill="#fff"/>
        <polygon points="480,315 505,255 535,255 555,315" fill="#f97316"/>
        <rect x="495" y="275" width="46" height="8" fill="#fff"/>
        <line x1="255" y1="265" x2="520" y2="265" stroke="#facc15" stroke-width="8" stroke-dasharray="16,12"/>
        """

    if n == 64:
        return "exterior", """
        <rect x="255" y="125" width="270" height="185" rx="10" fill="#0284c7" stroke="#0f172a" stroke-width="4"/>
        <rect x="285" y="102" width="160" height="26" rx="4" fill="#94a3b8" stroke="#334155" stroke-width="3" transform="rotate(-8 285 102)"/>
        <path d="M295,125 Q350,150 420,125" fill="none" stroke="#15803d" stroke-width="6"/>
        <circle cx="485" cy="110" r="20" fill="#f59e0b"/>
        <rect x="482" y="96" width="6" height="16" fill="#fff"/>
        <circle cx="485" cy="120" r="3.5" fill="#fff"/>
        """

    if n in (65, 66, 67, 68, 69, 70, 71):
        if n in (69, 70):
            return "night", """
            <rect x="195" y="110" width="180" height="16" rx="4" fill="#334155"/>
            <rect x="445" y="110" width="180" height="16" rx="4" fill="#334155"/>
            <circle cx="285" cy="135" r="24" fill="#facc15" opacity="0.16"/>
            <rect x="235" y="126" width="100" height="8" rx="3" fill="#475569"/>
            <rect x="485" y="126" width="100" height="8" rx="3" fill="#1e293b"/>
            <ellipse cx="410" cy="360" rx="250" ry="48" fill="#020617" opacity="0.65"/>
            """
        return "technical", """
        <rect x="260" y="95" width="230" height="215" rx="6" fill="#94a3b8" stroke="#1e293b" stroke-width="4"/>
        <rect x="280" y="115" width="190" height="175" fill="#1e293b"/>
        <rect x="300" y="135" width="28" height="45" fill="#475569"/>
        <rect x="340" y="135" width="28" height="45" fill="#475569"/>
        <rect x="380" y="135" width="28" height="45" fill="#475569"/>
        <path d="M314,180 Q325,245 365,260 Q410,275 430,210" fill="none" stroke="#ef4444" stroke-width="5"/>
        <path d="M354,180 Q380,235 455,250" fill="none" stroke="#facc15" stroke-width="5"/>
        <polygon points="410,120 390,162 415,162 398,202 438,152 412,152" fill="#facc15"/>
        """

    if n in (72, 73, 74):
        return "restroom" if n == 73 else "exterior", """
        <rect x="240" y="255" width="290" height="75" rx="6" fill="#475569"/>
        <ellipse cx="385" cy="360" rx="190" ry="36" fill="#713f12" opacity="0.72"/>
        <path d="M315,245 Q300,210 320,180 M385,245 Q370,210 390,180 M455,245 Q440,210 460,180" fill="none" stroke="#84cc16" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
        """

    if n in (75, 76, 77, 78, 79, 80):
        return "technical", """
        <rect x="210" y="100" width="170" height="115" rx="6" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
        <rect x="410" y="100" width="170" height="115" rx="6" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
        <rect x="224" y="114" width="142" height="87" fill="#1e293b"/>
        <rect x="424" y="114" width="142" height="87" fill="#020617"/>
        <path d="M245,140 L345,180 M345,140 L245,180" stroke="#ef4444" stroke-width="4"/>
        <circle cx="495" cy="158" r="24" fill="none" stroke="#f59e0b" stroke-width="4"/>
        <line x1="478" y1="141" x2="512" y2="175" stroke="#f59e0b" stroke-width="4"/>
        <rect x="290" y="245" width="190" height="36" rx="6" fill="#334155" stroke="#94a3b8" stroke-width="2"/>
        <path d="M320,281 Q335,318 370,305 M440,281 Q455,318 480,305" fill="none" stroke="#38bdf8" stroke-width="4"/>
        """

    if n in (81, 82, 83, 84, 85):
        return "interior", """
        <rect x="215" y="145" width="350" height="165" rx="8" fill="#cbd5e1" stroke="#475569" stroke-width="4"/>
        <rect x="235" y="165" width="140" height="145" fill="#64748b"/>
        <rect x="395" y="165" width="150" height="90" fill="#0284c7" opacity="0.25" stroke="#475569" stroke-width="3"/>
        <circle cx="305" cy="240" r="18" fill="#facc15" stroke="#1e293b" stroke-width="3"/>
        <rect x="293" y="246" width="24" height="22" rx="3" fill="#b45309"/>
        <circle cx="470" cy="210" r="24" fill="none" stroke="#ef4444" stroke-width="5"/>
        <line x1="453" y1="193" x2="487" y2="227" stroke="#ef4444" stroke-width="5"/>
        """

    if n in (86, 87, 88):
        return "interior", """
        <rect x="230" y="175" width="320" height="135" rx="6" fill="#78350f"/>
        <rect x="255" y="120" width="95" height="55" rx="4" fill="#0f172a" stroke="#475569" stroke-width="3"/>
        <rect x="405" y="152" width="110" height="23" rx="2" fill="#e2e8f0"/>
        <circle cx="465" cy="118" r="22" fill="none" stroke="#ef4444" stroke-width="5"/>
        <line x1="449" y1="102" x2="481" y2="134" stroke="#ef4444" stroke-width="5"/>
        """

    # n == 89 (bueiros obstruidos) and fallback
    return "exterior", """
    <rect x="250" y="338" width="290" height="62" rx="6" fill="#1e293b" stroke="#64748b" stroke-width="4"/>
    <g stroke="#475569" stroke-width="6">
      <line x1="275" y1="342" x2="275" y2="396"/>
      <line x1="315" y1="342" x2="315" y2="396"/>
      <line x1="355" y1="342" x2="355" y2="396"/>
      <line x1="395" y1="342" x2="395" y2="396"/>
      <line x1="435" y1="342" x2="435" y2="396"/>
      <line x1="475" y1="342" x2="475" y2="396"/>
      <line x1="515" y1="342" x2="515" y2="396"/>
    </g>
    <ellipse cx="385" cy="368" rx="145" ry="24" fill="#78350f" opacity="0.88"/>
    <circle cx="330" cy="360" r="14" fill="#65a30d"/>
    <circle cx="365" cy="374" r="16" fill="#854d0e"/>
    <circle cx="425" cy="364" r="18" fill="#4d7c0f"/>
    <ellipse cx="420" cy="395" rx="190" ry="22" fill="#0284c7" opacity="0.5"/>
    """


def main():
    PUBLIC_NC_DIR.mkdir(parents=True, exist_ok=True)

    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        catalog = json.load(f)

    copied = 0
    generated_svg = 0

    for nc in catalog["ncs"]:
        nc_id = nc["id"]
        slug = nc_id.lower()

        if nc_id in AI_GENERATED:
            src = BRAIN_DIR / AI_GENERATED[nc_id]
            dest = PUBLIC_NC_DIR / f"{slug}.jpg"
            if src.exists():
                shutil.copy2(src, dest)
                nc["imagePath"] = f"/images/nc/{slug}.jpg"
                copied += 1
                continue

        theme, artwork = build_defect_artwork(nc_id)
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  {scene_bg(theme)}
  {artwork}
  {inspector_badge()}
</svg>
"""
        dest_svg = PUBLIC_NC_DIR / f"{slug}.svg"
        with open(dest_svg, "w", encoding="utf-8") as f:
            f.write(svg)
        nc["imagePath"] = f"/images/nc/{slug}.svg"
        generated_svg += 1

    with open(CATALOG_PATH, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)

    print(f"Concluido! {copied} imagens AI (.jpg) copiadas + {generated_svg} ilustracoes vetoriais (.svg) geradas. Total: {copied + generated_svg}/89.")


if __name__ == "__main__":
    main()
