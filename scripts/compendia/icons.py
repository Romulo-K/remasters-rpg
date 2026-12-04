"""Gera os ícones próprios do sistema (SVG 512×512): fundo arredondado na cor da categoria e símbolo branco."""
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "icons")

# Cores por família (tons do tema do sistema).
FAMILIES = {
    "equip": ("#205f78", "#123a4a"),
    "danger": ("#9b2f3a", "#5a161e"),
    "feat": ("#6b4fa0", "#3b2a5e"),
    "martial": ("#a0522d", "#5e2e16"),
    "rules": ("#4f6168", "#2b363b"),
    "category": ("#1f7a5c", "#0f4535"),
}

W = 'fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"'
F = 'fill="#fff"'

GLYPHS = {
    # Espada na diagonal com guarda.
    "arma-corpo-a-corpo": ("equip", f'<path {W} d="M150 362 L340 172 L372 140 L372 172 L340 204 L150 394 Z"/><path {W} d="M124 300 L212 388"/><path {W} d="M118 394 L150 362"/>'),
    # Pistola.
    "arma-a-distancia": ("equip", f'<path {F} d="M112 196 h264 a24 24 0 0 1 24 24 v32 a24 24 0 0 1 -24 24 h-108 l-28 120 h-70 l26 -120 h-84 a24 24 0 0 1 -24 -24 v-32 a24 24 0 0 1 24 -24 z"/><rect {F} x="352" y="176" width="40" height="20" rx="6"/>'),
    # Shuriken.
    "arma-de-arremesso": ("equip", f'<path {F} d="M256 92 L292 220 L420 256 L292 292 L256 420 L220 292 L92 256 L220 220 Z"/><circle cx="256" cy="256" r="26" fill="#123a4a"/>'),
    # Garrafa quebrada.
    "arma-improvisada": ("equip", f'<path {W} d="M232 108 h48 v70 l40 50 v176 a20 20 0 0 1 -20 20 h-88 a20 20 0 0 1 -20 -20 v-176 l40 -50 z"/><path {W} d="M196 300 l30 -24 l24 30 l28 -26 l38 22"/>'),
    # Bomba com pavio.
    "explosivo": ("danger", f'<circle {F} cx="236" cy="298" r="118"/><path {W} d="M300 196 l36 -36"/><path {W} d="M336 160 q30 -40 70 -20"/><path {F} d="M396 96 l10 28 l28 10 l-28 10 l-10 28 l-10 -28 l-28 -10 l28 -10 z"/>'),
    # Mochila.
    "equipamento": ("equip", f'<path {W} d="M160 216 a96 96 0 0 1 192 0 v176 a24 24 0 0 1 -24 24 h-144 a24 24 0 0 1 -24 -24 z"/><path {W} d="M216 136 a40 40 0 0 1 80 0"/><path {W} d="M160 260 h192"/><path {W} d="M232 300 v36 h48 v-36"/><path {W} d="M120 260 v108 M392 260 v108"/>'),
    # Carro.
    "veiculo": ("equip", f'<path {F} d="M104 300 l40 -96 a28 28 0 0 1 26 -18 h172 a28 28 0 0 1 26 18 l40 96 v64 h-304 z"/><circle cx="168" cy="368" r="34" fill="#123a4a" stroke="#fff" stroke-width="16"/><circle cx="344" cy="368" r="34" fill="#123a4a" stroke="#fff" stroke-width="16"/><path d="M168 280 l24 -60 h128 l24 60 z" fill="#123a4a"/>'),
    # Frasco com caveira estilizada (gota).
    "veneno": ("danger", f'<path {W} d="M220 104 h72 M232 104 v80 l-84 140 a52 52 0 0 0 44 80 h128 a52 52 0 0 0 44 -80 l-84 -140 v-80"/><path {F} d="M256 286 c-30 34 -30 70 0 70 c30 0 30 -36 0 -70 z"/>'),
    # Estrela de vantagem.
    "vantagem": ("feat", f'<path {F} d="M256 92 l48 106 l116 12 l-88 78 l26 114 l-102 -60 l-102 60 l26 -114 l-88 -78 l116 -12 z"/>'),
    # Punho fechado (postura).
    "postura": ("martial", f'<path {F} d="M160 228 a28 28 0 0 1 56 0 v-28 a28 28 0 0 1 56 0 v8 a28 28 0 0 1 56 0 v20 a28 28 0 0 1 56 0 v84 a120 120 0 0 1 -120 120 h-24 a80 80 0 0 1 -80 -80 z"/><path d="M216 228 v40 M272 208 v60 M328 228 v40" stroke="#5e2e16" stroke-width="12" stroke-linecap="round"/>'),
    # Punho com raios (golpe especial).
    "golpe-especial": ("martial", f'<path {F} d="M196 236 a24 24 0 0 1 48 0 v-20 a24 24 0 0 1 48 0 v20 a24 24 0 0 1 48 0 v76 a100 100 0 0 1 -100 100 h-12 a68 68 0 0 1 -68 -68 z"/><path {W} d="M108 172 l52 30 M96 256 l60 0 M108 340 l52 -30 M152 112 l40 52"/>'),
    # Escudo com exclamação (condição).
    "condicao": ("rules", f'<path {W} d="M256 92 l144 52 v100 c0 96 -64 156 -144 180 c-80 -24 -144 -84 -144 -180 v-100 z"/><path {W} d="M256 196 v96"/><circle {F} cx="256" cy="348" r="18"/>'),
    # Gota com cruz (aflição).
    "aflicao": ("danger", f'<path {W} d="M256 96 c-80 110 -120 170 -120 220 a120 120 0 0 0 240 0 c0 -50 -40 -110 -120 -220 z"/><path {W} d="M256 268 v104 M204 320 h104"/>'),
    # Categorias de habilidade.
    "categoria-criacao": ("category", f'<path {W} d="M256 96 l140 80 v160 l-140 80 l-140 -80 v-160 z"/><path {W} d="M116 176 l140 80 l140 -80 M256 256 v160"/>'),
    "categoria-controle": ("category", f'<circle {W} cx="256" cy="256" r="72"/><path {W} d="M256 96 v64 M256 352 v64 M96 256 h64 M352 256 h64"/><circle {F} cx="256" cy="256" r="24"/>'),
    "categoria-evocao": ("category", f'<circle {W} cx="256" cy="256" r="150"/><path {W} d="M256 116 l42 96 l104 10 l-78 70 l22 102 l-90 -54 l-90 54 l22 -102 l-78 -70 l104 -10 z"/>'),
    "categoria-identificacao": ("category", f'<path {W} d="M84 256 c48 -84 120 -124 172 -124 s124 40 172 124 c-48 84 -120 124 -172 124 s-124 -40 -172 -124 z"/><circle {F} cx="256" cy="256" r="56"/>'),
    "categoria-omissao": ("category", f'<path {W} d="M84 256 c48 -84 120 -124 172 -124 s124 40 172 124 c-48 84 -120 124 -172 124 s-124 -40 -172 -124 z"/><path {W} d="M120 400 L392 112"/>'),
    "categoria-manipulacao-mental": ("category", f'<path {W} d="M256 120 c-80 0 -132 52 -132 120 c0 44 20 76 52 96 v60 h160 v-60 c32 -20 52 -52 52 -96 c0 -68 -52 -120 -132 -120 z"/><path {W} d="M208 236 c24 -32 72 -32 96 0 c-24 32 -72 32 -96 0 z"/>'),
    "categoria-reforco": ("category", f'<path {W} d="M152 300 L256 196 L360 300"/><path {W} d="M152 404 L256 300 L360 404"/><path {W} d="M196 128 h120"/>'),
    "categoria-recuperacao": ("category", f'<path {W} d="M256 404 c-120 -78 -156 -142 -156 -196 a76 76 0 0 1 156 -36 a76 76 0 0 1 156 36 c0 54 -36 118 -156 196 z"/><path {W} d="M256 220 v104 M204 272 h104"/>'),
    "categoria-condicao": ("category", f'<path {W} d="M256 96 c88 0 152 64 152 152 c0 104 -88 168 -152 168 c-64 0 -152 -64 -152 -168 c0 -88 64 -152 152 -152 z"/><path {W} d="M196 228 l40 40 M236 228 l-40 40 M276 228 l40 40 M316 228 l-40 40 M200 340 c36 -24 76 -24 112 0"/>'),
}


def svg(name, family, glyph):
    top, bottom = FAMILIES[family]
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
        f'<defs><linearGradient id="g-{name}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bottom}"/></linearGradient></defs>'
        f'<rect x="16" y="16" width="480" height="480" rx="96" fill="url(#g-{name})"/>'
        '<rect x="16" y="16" width="480" height="480" rx="96" fill="none" stroke="#000" stroke-opacity="0.25" stroke-width="8"/>'
        f"{glyph}</svg>\n"
    )


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, (family, glyph) in GLYPHS.items():
        with open(os.path.join(OUT, f"{name}.svg"), "w", encoding="utf-8") as fh:
            fh.write(svg(name, family, glyph))
    print(len(GLYPHS), "ícones")


if __name__ == "__main__":
    main()
