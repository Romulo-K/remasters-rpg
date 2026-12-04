"""
Gera os compêndios do sistema a partir do texto do livro (livro.txt).

Uso:  python3 scripts/compendia/extract.py <caminho/livro.txt>
Saída: compendia/<pacote>.json (lista de documentos com _id fixo) e compendia/manifest.json.

Cada pacote é revisado por amostragem nos testes (tests/compendia.test.ts).
"""
import hashlib
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bookparse import UPPER, clean, doc_id, load_lines, section, slug, split_entries, title_case, to_html  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "compendia")
ICON = "systems/remasters-rpg/assets/icons"
SEEDED = {"remasters-rpg": {"seeded": True}}

TRAIT_IDS = {
    "automática": "automatica",
    "aparar": "aparar",
    "alcance": "alcance",
    "assassino": "assassino",
    "duas mãos": "duas-maos",
    "energia": "energia",
    "especial": "especial",
    "largo": "largo",
    "leve": "leve",
    "mortífero": "mortifero",
    "oscilante": "oscilante",
    "perfurante": "perfurante",
    "versátil": "versatil",
    "arremessável": "arremessavel",
}
SPECIAL_BY_WEAPON = {
    "Arco": "arco",
    "Bazuca": "bazuca",
    "Canhão": "bazuca",
    "Bumerangue": "bumerangue",
    "Chicote": "chicote",
    "Corrente": "chicote",
    "Escopeta": "escopeta",
    "Escudo": "escudo",
    "Lança Chamas": "lanca-chamas",
    "Soqueira": "soqueira",
    "Garras": "soqueira",
}


def item(pack, name, type_, img, system, extra=None):
    doc = {
        "_id": doc_id(pack, name),
        "name": name,
        "type": type_,
        "img": img,
        "system": system,
        "effects": [],
        "flags": SEEDED,
    }
    if extra:
        doc.update(extra)
    return doc


def price(text):
    m = re.search(r"\d+", text or "")
    return int(m.group(0)) if m else 0


def weight(text):
    text = (text or "").strip()
    if not text or text in {"—", "-"}:
        return 0, 1
    if "/" in text:
        count, per = text.split("/", 1)
        count = int(count)
        return round(int(per) / count, 3), count
    return float(text), 1


def parse_traits(text, weapon_name):
    traits = []
    if not text or text.strip() in {"—", "-"}:
        return traits
    for raw in re.split(r"\s*[·,]\s*", text.strip()):
        m = re.match(r"(.+?)\s*(\d+)?$", raw.strip())
        name = m.group(1).strip().lower()
        trait_id = TRAIT_IDS.get(name)
        if not trait_id:
            raise ValueError(f"traço desconhecido: {raw} ({weapon_name})")
        trait = {"id": trait_id, "value": int(m.group(2) or 0)}
        if trait_id == "especial":
            subtype = SPECIAL_BY_WEAPON.get(weapon_name)
            if subtype:
                trait["subtype"] = subtype
        traits.append(trait)
    return traits


def parse_die(text):
    text = (text or "").strip()
    if text in {"—", "-", ""}:
        return 0, "d6"
    m = re.search(r"(\d*)d(\d+)(?!.*d)", text)  # último dado (Escopeta 1d8–3d8 → 3d8)
    return int(m.group(1) or 1), f"d{m.group(2)}"


def columns(line):
    return [c.strip() for c in re.split(r"\s{2,}", line.strip()) if c.strip()]


# ---------------------------------------------------------------- armas


def weapons(lines, trait_html):
    docs = []
    tables = [
        ("ARMAS CORPO A CORPO", "melee", ["name", "price", "damage", "weight", "traits"]),
        ("ARMAS A DISTÂNCIA", "ranged", ["name", "price", "damage", "distance", "weight", "ammo", "traits"]),
        ("ARMAS DE ARREMESSO", "thrown", ["name", "price", "damage", "distance", "weight", "traits"]),
    ]
    icons = {"melee": "arma-corpo-a-corpo", "ranged": "arma-a-distancia", "thrown": "arma-de-arremesso"}
    for title, category, cols in tables:
        start = next(i for i, l in enumerate(lines) if l.strip() == title)
        for line in lines[start + 2 :]:
            if not line.strip():
                continue
            if line.strip().isupper() or line.startswith("A coluna") or line.strip().startswith("EXPLOSIVOS"):
                break
            values = columns(line)
            if len(values) < len(cols) - 1:
                break
            if len(values) == len(cols) - 1:  # sem traços (—) ou distância vazia
                if category == "ranged" and values[-1] == "—":
                    pass
            row = dict(zip(cols, values + ["—"] * (len(cols) - len(values))))
            if category == "ranged" and row["name"] == "Lança Chamas":
                # "Lança Chamas  $25  3d6  -  3  4  Duas Mãos · Energia · Especial"
                row = dict(zip(cols, values)) if len(values) == len(cols) else row
            name = row["name"]
            if name == "Desarmado":
                continue  # ataque desarmado já existe na ficha
            dice, die = parse_die(row["damage"])
            dist_text = row.get("distance", "")
            nums = [int(n) for n in re.findall(r"\d+", dist_text or "")]
            effective, maximum = (nums[0], nums[-1]) if nums else (0, 0)
            w, qty = weight(row["weight"])
            traits = parse_traits(row["traits"], name)
            if category == "thrown" and not any(t["id"] == "arremessavel" for t in traits):
                traits.append({"id": "arremessavel", "value": 0})
            two_hands = any(t["id"] == "duas-maos" for t in traits)
            ammo = int(row["ammo"]) if category == "ranged" and row.get("ammo", "").isdigit() else 0
            notes = []
            if name == "Escopeta":
                notes.append("<p><strong>Escopeta.</strong> O dano varia com a distância: 3d8 até 4 unidades, 2d8 até 8, 1d8 a 12 ou mais.</p>")
            if category == "thrown" and qty > 1:
                notes.append(f"<p><strong>Peso.</strong> {qty} unidades têm taxa de peso 1; o preço vale para esse conjunto.</p>")
            description = "".join(notes) + "".join(trait_html[t["id"]] for t in traits if t["id"] in trait_html)
            docs.append(
                item(
                    "armas",
                    name,
                    "weapon",
                    f"{ICON}/{icons[category]}.svg",
                    {
                        "description": description,
                        "quantity": qty,
                        "weight": w,
                        "status": "stowed",
                        "price": price(row["price"]),
                        "tags": [],
                        "weapon": {
                            "category": category,
                            "range": "melee" if category == "melee" else str(effective),
                            "improvised": False,
                            "grip": "two" if two_hands else "one",
                            "traits": traits,
                            "distance": {"effective": effective, "max": maximum},
                            "ammo": {"value": ammo, "max": ammo},
                            "hit": {"attribute": "auto", "bonuses": []},
                            "damage": {
                                "attribute": "auto",
                                "base": {"dice": dice, "die": die, "type": "elemental" if any(t["id"] == "energia" for t in traits) else "physical"},
                                "bonuses": [],
                            },
                        },
                    },
                )
            )
    return docs


def improvised_weapons(lines, trait_html):
    body, _ = section(lines, r"^ARMAS IMPROVISADAS$", r"^ASFIXIA$")
    docs = []
    for line in body:
        m = re.match(r"^\s*(Objeto (?:Pequeno|Médio|Grande))\s{2,}d(\d+)\s{2,}(.+)$", line)
        if not m:
            continue
        name, die, traits_text = m.group(1), m.group(2), m.group(3)
        traits = parse_traits(traits_text.replace(",", " ·"), name)
        intro = "<p>Arma improvisada: o personagem não adiciona o BR nos ataques. O Narrador pode mudar o tipo de dano conforme o objeto.</p>"
        docs.append(
            item(
                "armas",
                f"Arma Improvisada ({name.split()[-1]})",
                "weapon",
                f"{ICON}/arma-improvisada.svg",
                {
                    "description": intro + "".join(trait_html[t["id"]] for t in traits if t["id"] in trait_html),
                    "quantity": 1,
                    "weight": 0,
                    "status": "stowed",
                    "price": 0,
                    "tags": [],
                    "weapon": {
                        "category": "melee",
                        "range": "melee",
                        "improvised": True,
                        "grip": "two" if any(t["id"] == "duas-maos" for t in traits) else "one",
                        "traits": traits,
                        "distance": {"effective": 0, "max": 0},
                        "ammo": {"value": 0, "max": 0},
                        "hit": {"attribute": "auto", "bonuses": []},
                        "damage": {"attribute": "auto", "base": {"dice": 1, "die": f"d{die}", "type": "physical"}, "bonuses": []},
                    },
                },
            )
        )
    return docs


def trait_descriptions(lines):
    body, _ = section(lines, r"^TRAÇOS$", r"^ARMAS CORPO A CORPO$")
    names = {"AUTOMÁTICA", "APARAR", "ALCANCE", "ASSASSINO", "DUAS MÃOS", "ENERGIA", "ESPECIAL", "LARGO", "LEVE", "MORTÍFERO", "OSCILANTE", "PERFURANTE", "VERSÁTIL"}
    result = {}
    current, buf = None, []
    for line in body:
        if line.strip() in names:
            if current:
                result[current] = buf
            current, buf = line.strip(), []
        elif current:
            buf.append(line)
    if current:
        result[current] = buf
    out = {}
    for name, text in result.items():
        trait_id = TRAIT_IDS[name.lower()]
        inner = to_html(text)
        out[trait_id] = f"<h4>{html.escape(title_case(name))}</h4>{inner}"
        TRAIT_NAMES[trait_id] = title_case(name)
    return out


TRAIT_NAMES = {}


# ---------------------------------------------------------------- explosivos, venenos


ENTRY_RANK_PRICE = re.compile(r"^\s*([" + UPPER + r"][" + UPPER + r" '’\-]+?)\s{3,}RANK ([DCBAS]) · (\$[\d+]+)\s*$")


def explosives(lines):
    body, _ = section(lines, r"^EXPLOSIVOS$", r"^EQUIPAMENTOS E SERVIÇOS$")
    table = {}
    for line in body:
        values = columns(line)
        if len(values) == 5 and values[0] != "Nome":
            table[values[0]] = values
    docs = []
    for m, text in split_entries(body, ENTRY_RANK_PRICE):
        name = title_case(m.group(1))
        row = table.get(name) or table.get(name.replace("De", "de"))
        w, qty = weight(row[4] if row else "2/1")
        dist = row[3] if row else "6"
        intro = (
            f"<p><strong>Rank {m.group(2)}.</strong> Arremessar custa uma ação (sem ataque, salvo local de difícil acesso); "
            f"distância {dist}. Detona ao tocar uma superfície.</p>"
        )
        docs.append(
            item(
                "explosivos",
                name,
                "consumable",
                f"{ICON}/explosivo.svg",
                {"description": intro + to_html(text), "quantity": 1, "weight": w, "status": "stowed", "price": price(m.group(3)), "tags": [{"name": "explosivo", "tooltip": ""}]},
            )
        )
    return docs


def poisons(lines):
    body, _ = section(lines, r"^VENENOS$", r"^CAPÍTULO 5$")
    docs = []
    intro = "<p>Um veneno comprado tem três usos; cada aplicação consome um.</p>"
    for m, text in split_entries(body, ENTRY_RANK_PRICE):
        lines_ = [l for l in text if not l.strip().startswith("Sobre Venenos")]
        cut = next((i for i, l in enumerate(lines_) if "Sobre Venenos" in l or l.strip().startswith("A quantidade limitada")), None)
        if cut is not None:
            lines_ = lines_[:cut]
        name = title_case(m.group(1))
        docs.append(
            item(
                "venenos",
                name,
                "consumable",
                f"{ICON}/veneno.svg",
                {
                    "description": f"<p><strong>Rank {m.group(2)}.</strong></p>" + to_html(lines_) + intro,
                    "quantity": 3,
                    "weight": 0,
                    "status": "stowed",
                    "price": price(m.group(3)),
                    "tags": [{"name": "veneno", "tooltip": ""}],
                },
            )
        )
    return docs


# ---------------------------------------------------------------- equipamentos e veículos


def general_items(lines):
    body, _ = section(lines, r"^ITENS GERAIS$", r"^SERVIÇOS$")
    table = []
    desc_start = 0
    for i, line in enumerate(body):
        values = columns(line)
        if len(values) == 3 and values[2].startswith("$"):
            table.append(values)
        elif table and line.strip() and not line.startswith(" "):
            desc_start = i
            break
    descriptions = {}
    current, buf = None, []
    for line in body[desc_start:]:
        m = re.match(r"^([" + UPPER + r"][^.]{1,40})\. (.*)$", line)
        if m and m.group(1) in {row[0] for row in table}:
            if current:
                descriptions[current] = buf
            current, buf = m.group(1), [line]
        elif current:
            buf.append(line)
    if current:
        descriptions[current] = buf
    docs = []
    consumables = {"Antídoto", "Chá de Ervas", "Lanche", "Munição"}
    for name, w, cost in table:
        text = descriptions.get(name, [])
        description = to_html(text)
        description = re.sub(r"^<p><strong>[^<]+</strong>\s*", "<p>", description) if description.startswith("<p><strong>") else description
        description = re.sub(r"^<p>" + re.escape(name) + r"\.\s*", "<p>", description)
        docs.append(
            item(
                "equipamentos",
                name,
                "consumable" if name in consumables else "item",
                f"{ICON}/equipamento.svg",
                {"description": description, "quantity": 1, "weight": weight(w)[0], "status": "stowed", "price": price(cost), "tags": []},
            )
        )
    return docs


def vehicles(lines):
    body, _ = section(lines, r"^VEÍCULOS$", r"^VENENOS$")
    rows = []
    for line in body:
        values = columns(line)
        if len(values) == 6 and values[0] != "Nome" and "/" in values[1]:
            rows.append(values)
    names = {row[0] for row in rows}
    descriptions, current, buf = {}, None, []
    for line in body:
        m = re.match(r"^([" + UPPER + r"][^.]{1,30})\. (.*)$", line)
        if m and m.group(1) in names:
            if current:
                descriptions[current] = buf
            current, buf = m.group(1), [m.group(2)]
        elif current and line.strip() and not line.strip().startswith("Legenda"):
            buf.append(line)
    if current:
        descriptions[current] = buf
    docs = []
    for name, life, speed, passengers, cargo, cost in rows:
        hp, res = life.split("/")
        move, top = speed.split("/", 1)
        drivers, seats = passengers.split("/", 1)
        stats = (
            "<table><tbody>"
            f"<tr><th>HP</th><td>{hp}</td><th>Resistência física</th><td>{res}</td></tr>"
            f"<tr><th>Movimento (Pilotar)</th><td>{move} unidades</td><th>Velocidade máxima</th><td>{html.escape(top)}</td></tr>"
            f"<tr><th>Motoristas</th><td>{drivers}</td><th>Passageiros</th><td>{html.escape(seats)}</td></tr>"
            f"<tr><th>Carga</th><td>{html.escape(cargo)}</td><th>Preço</th><td>{html.escape(cost)}</td></tr>"
            "</tbody></table><p>Veículos são imunes a dano mental.</p>"
        )
        docs.append(
            item(
                "veiculos",
                name,
                "misc",
                f"{ICON}/veiculo.svg",
                {"description": to_html(descriptions.get(name, [])) + stats, "quantity": 1, "weight": 0, "status": "stowed", "price": price(cost), "tags": [{"name": "veiculo", "tooltip": ""}]},
            )
        )
    return docs


# ---------------------------------------------------------------- vantagens, posturas e golpes

FEAT_HEADER = re.compile(r"^\s*([" + UPPER + r"][" + UPPER + r"0-9 ,'’\-–/()]+?)\s{3,}RANK ([DCBAS])\s*$")
ACTION_HEADER = re.compile(r"^\s*([" + UPPER + r"][" + UPPER + r"0-9 ,'’\-–/()!?]+?)\s{3,}(◆+|⟲\s*REAÇÃO|⟲|AÇÃO LIVRE|◇)\s*$")


def action_label(marker):
    marker = marker.strip()
    if marker.startswith("⟲"):
        return "⟲ Reação", "reaction"
    if marker == "AÇÃO LIVRE" or marker == "◇":
        return "◇ Ação livre", "free"
    return marker, str(len(marker))


def feat_body_html(text):
    """Corpo da vantagem: separa ações especiais (com título e símbolo) em blocos próprios."""
    parts, buf = [], []
    for line in text:
        m = ACTION_HEADER.match(line)
        if m:
            if buf:
                parts.append(to_html(buf))
                buf = []
            label, _ = action_label(m.group(2))
            parts.append(f"<h4>{html.escape(title_case(m.group(1)))} <span class=\"rmrpg-action-cost\">{html.escape(label)}</span></h4>")
        else:
            buf.append(line)
    if buf:
        parts.append(to_html(buf))
    return "".join(parts)


def feats(lines):
    body, _ = section(lines, r"^VANTAGENS$", r"^LISTA DE POSTURAS — ARTISTA MARCIAL$")
    docs = []
    for m, text in split_entries(body, FEAT_HEADER):
        name = title_case(m.group(1))
        requirement = ""
        rest = list(text)
        for i, line in enumerate(rest):
            if line.strip():
                rm = re.match(r"^\s*Requisitos?:\s*(.+)$", line)
                if rm:
                    requirement = rm.group(1).strip()
                    rest = rest[:i] + rest[i + 1 :]
                break
        docs.append(
            item(
                "vantagens",
                name,
                "feat",
                f"{ICON}/vantagem.svg",
                {"description": feat_body_html(rest), "quantity": 1, "weight": 0, "status": "stowed", "price": 0, "tags": [], "requirements": requirement, "rank": m.group(2)},
            )
        )
    return docs


POSTURE_HEADER = re.compile(r"^\s*(POSTURA [" + UPPER + r" ]+?)\s*$")


def postures(lines):
    body, _ = section(lines, r"^LISTA DE POSTURAS — ARTISTA MARCIAL$", r"^GOLPES ESPECIAIS — ARTISTA MARCIAL$")
    docs = []
    for m, text in split_entries(body, POSTURE_HEADER):
        name = title_case(m.group(1))
        description = "<p><strong>Postura (Artista Marcial).</strong> Assumida com a ação livre Assumir Postura; dura até o fim da cena. Só uma postura ativa por vez.</p>" + to_html(text)
        docs.append(
            item(
                "artes-marciais",
                name,
                "acao",
                f"{ICON}/postura.svg",
                {"description": description, "quantity": 1, "weight": 0, "status": "stowed", "price": 0, "tags": [{"name": "acao", "tooltip": ""}, {"name": "postura", "tooltip": ""}], "action": {"cost": "free"}},
            )
        )
    return docs


def strikes(lines):
    body, _ = section(lines, r"^GOLPES ESPECIAIS — ARTISTA MARCIAL$", r"^CRIAÇÃO DE HABILIDADE$|^CAPÍTULO 3$")
    docs = []
    rule = "<p><strong>Golpe especial (Artista Marcial).</strong> Só pode ser usado sob uma postura. Testes de atributo: CD = 12 + Coordenação + BR.</p>"
    for m, text in split_entries(body, ACTION_HEADER):
        name = title_case(m.group(1))
        _, cost = action_label(m.group(2))
        tags = [{"name": "reacao" if cost == "reaction" else "acao", "tooltip": ""}, {"name": "golpe-especial", "tooltip": ""}]
        docs.append(
            item(
                "artes-marciais",
                name,
                "acao",
                f"{ICON}/golpe-especial.svg",
                {"description": rule + to_html(text), "quantity": 1, "weight": 0, "status": "stowed", "price": 0, "tags": tags, "action": {"cost": cost}},
            )
        )
    return docs


# ---------------------------------------------------------------- efeitos de categoria

CATEGORY_TITLES = {
    "CRIAÇÃO": "criacao",
    "CONTROLE": "controle",
    "EVOCAÇÃO": "evocao",
    "IDENTIFICAÇÃO": "identificacao",
    "OMISSÃO": "omissao",
    "MANIPULAÇÃO MENTAL": "manipulacao-mental",
    "REFORÇO": "reforco",
    "RECUPERAÇÃO": "recuperacao",
}
CATEGORY_NAMES = {
    "criacao": "Criação",
    "controle": "Controle",
    "evocao": "Evocação",
    "identificacao": "Identificação",
    "omissao": "Omissão",
    "manipulacao-mental": "Manipulação Mental",
    "reforco": "Reforço",
    "recuperacao": "Recuperação",
    "condicao": "Condição",
}
OPTION_HEADER = re.compile(r"^\s*([" + UPPER + r"][" + UPPER + r"0-9 ,'’\-–/()]+?)\s{3,}(\d+) PC\s*$")
AMPLIFICATIONS = ["Força", "Precisão", "Agilidade", "Intelecto", "Sentidos Aguçados", "Presença"]
SPECIAL_TRAITS = ["Voo", "Deslocamento Especial", "Resistência Climática", "Escavar", "Respiração Especial", "Membros Múltiplos", "Membros Alongados", "Longevidade"]
GRADED = [
    ("apodrecimento", "Apodrecimento"),
    ("atordoado", "Atordoado"),
    ("desprotegido", "Desprotegido"),
    ("dormindo", "Dormindo"),
    ("efeito-continuo", "Efeito Contínuo"),
    ("enfraquecido", "Enfraquecido"),
    ("enfurecido", "Enfurecido"),
    ("lentidao", "Lentidão"),
    ("marcado", "Marcado"),
    ("medo", "Medo"),
    ("pesado", "Pesado"),
    ("cego", "Cego"),
    ("surdo", "Surdo"),
]


def category_effect(name, category, cost, description, extra=None):
    system = {
        "description": description,
        "quantity": 1,
        "weight": 0,
        "status": "stowed",
        "price": 0,
        "tags": [],
        "category": category,
        "cost": cost,
        "grade": 1,
        "condition": "",
        "conditionDetail": "",
        "castingActions": 0,
    }
    if extra:
        system.update(extra)
    return item("efeitos-de-categoria", name, "category-effect", f"{ICON}/categoria-{category}.svg", system)


def category_effects(lines, conditions_html):
    body, _ = section(lines, r"^CATEGORIAS$", r"^CARACTERÍSTICAS$")
    docs = []
    category = None
    current = None  # (name, cost, lines)

    def flush():
        if not current:
            return
        name, cost, text = current
        label = title_case(name)
        if label == "Amplificação de Atributo":
            intro, subs = split_named(text, AMPLIFICATIONS)
            for sub in AMPLIFICATIONS:
                docs.append(category_effect(f"Reforço ({label}: {sub})", category, cost, to_html(intro) + to_html(subs.get(sub, []))))
            return
        docs.append(category_effect(f"{CATEGORY_NAMES[category]} ({label})", category, cost, to_html(text)))

    i = 0
    while i < len(body):
        line = body[i]
        stripped = line.strip()
        if stripped in CATEGORY_TITLES and line == line.lstrip():
            flush()
            current = None
            category = CATEGORY_TITLES[stripped]
        elif stripped == "MANIFESTAÇÃO" or stripped == "CONDIÇÃO":
            flush()
            current = None
            category = None
        elif stripped.startswith("CARACTERÍSTICA ESPECIAL") and "Variável" in stripped:
            flush()
            current = None
            block = []
            i += 1
            while i < len(body) and not OPTION_HEADER.match(body[i]):
                block.append(body[i])
                i += 1
            intro_end = next(k for k, l in enumerate(block) if l.strip().startswith("Característica Especial"))
            intro = block[:intro_end]
            costs = {}
            for l in block[intro_end:]:
                cm = re.match(r"^\s*(" + "|".join(SPECIAL_TRAITS) + r")\s{2,}(\d+) PC\s*$", l)
                if cm:
                    costs[cm.group(1)] = int(cm.group(2))
            _, subs = split_named(block[intro_end:], SPECIAL_TRAITS, inline=True)
            for sub in SPECIAL_TRAITS:
                docs.append(category_effect(f"Reforço (Característica Especial: {sub})", "reforco", costs[sub], to_html(intro) + to_html(subs.get(sub, []))))
            continue
        else:
            m = OPTION_HEADER.match(line)
            if m and category:
                flush()
                current = (m.group(1), int(m.group(2)), [])
            elif current:
                current[2].append(line)
        i += 1
    flush()

    for cid, label in GRADED:
        docs.append(
            category_effect(
                f"Condição ({label})",
                "condicao",
                3,
                "<p>Inflige a condição; o alvo faz um teste de atributo para evitá-la. Grau 1–2 custa 3 PC; grau 3–4 custa 6 PC (graus 2/3/4 exigem Rank C/B/A). Ajuste o grau na ficha do efeito.</p>"
                + conditions_html.get(cid, ""),
                {"condition": cid, "grade": 1},
            )
        )
    return docs


def split_named(text, names, inline=False):
    """Separa sub-opções nomeadas ('Força' numa linha própria, ou 'Voo. texto' em linha)."""
    intro, subs, current = [], {}, None
    for line in text:
        s = line.strip()
        hit = None
        for name in names:
            if (not inline and s == name) or (inline and s.startswith(name + ".")):
                hit = name
        if hit:
            current = hit
            subs[current] = [s[len(hit) + 1 :].strip()] if inline else []
        elif current:
            subs[current].append(line)
        else:
            intro.append(line)
    return intro, subs


# ---------------------------------------------------------------- condições e aflições (diários)


def table_rows(text):
    """Linhas tipo '1º   efeito'; qualquer outra linha não vazia continua a anterior (o recuo muda entre páginas)."""
    rows = []
    for line in text:
        m = re.match(r"^\s*(\d+º|\d)\s{2,}(.+)$", line)
        if m:
            rows.append([m.group(1), m.group(2).strip()])
        elif rows and line.strip():
            joiner = "" if rows[-1][1].endswith("-") else " "
            rows[-1][1] += joiner + line.strip()
    return rows


CONDITION_HEADER = re.compile(r"^\s*([" + UPPER + r"][" + UPPER + r" ]{2,})\s*$")


def conditions(lines):
    body, _ = section(lines, r"^CONDIÇÕES$", r"^EQUIPAMENTOS$")
    pages, special = [], False
    html_by_id = {}
    for m, text in split_entries(body, CONDITION_HEADER):
        title = m.group(1).strip()
        if title == "CONDIÇÕES ESPECIAIS":
            special = True
            continue
        intro, table_text = [], []
        in_table = False
        for line in text:
            if re.match(r"^\s*(Grau|1d6)\s{2,}Efeito", line):
                in_table = True
                continue
            (table_text if in_table else intro).append(line)
        rows = table_rows(table_text)
        content = to_html(intro)
        if rows:
            head = "1d6" if rows[0][0].isdigit() else "Grau"
            content += f"<table><thead><tr><th>{head}</th><th>Efeito</th></tr></thead><tbody>"
            content += "".join(f"<tr><td>{html.escape(k)}</td><td>{html.escape(v)}</td></tr>" for k, v in rows)
            content += "</tbody></table>"
        name = title_case(title)
        cid = slug(name)
        html_by_id[cid] = content
        pages.append({"name": name, "special": special, "content": content})
    return pages, html_by_id


AFFLICTION_HEADER = re.compile(r"^\s*([" + UPPER + r"][" + UPPER + r" ]+?)\s{3,}RANK ([DCBAS])\s*$")


def afflictions(lines):
    body, _ = section(lines, r"^LISTA DE AFLIÇÕES$", r"^ARMAS IMPROVISADAS$")
    pages = []
    for m, text in split_entries(body, AFFLICTION_HEADER):
        text = [l for l in text if not l.startswith("[Nota de revisão") and "manuscrito original" not in l and "incompleto e não" not in l and "fato criado" not in l]
        pages.append({"name": title_case(m.group(1)), "content": f"<p><strong>Rank {m.group(2)}.</strong></p>" + to_html(text)})
    return pages


def services_and_living(lines):
    services, _ = section(lines, r"^SERVIÇOS$", r"^CUSTO DE VIDA$")
    living, _ = section(lines, r"^CUSTO DE VIDA$", r"^VEÍCULOS$")

    def priced_page(text, label):
        rows, desc_start = [], 0
        for i, line in enumerate(text):
            values = columns(line)
            if len(values) == 2 and values[1].startswith("$"):
                rows.append(values)
            elif rows and line.strip() and not line.startswith(" "):
                desc_start = i
                break
        table = f"<table><thead><tr><th>{label}</th><th>Preço</th></tr></thead><tbody>" + "".join(
            f"<tr><td>{html.escape(a)}</td><td>{html.escape(b)}</td></tr>" for a, b in rows
        ) + "</tbody></table>"
        return table + to_html(text[desc_start:])

    return [
        {"name": "Serviços", "content": priced_page(services, "Serviço")},
        {"name": "Custo de Vida", "content": priced_page(living, "Estilo de vida")},
    ]


def journal(pack, name, pages, img):
    jid = doc_id(pack, name)
    return {
        "_id": jid,
        "name": name,
        "img": img,
        "pages": [
            {
                "_id": doc_id(f"{pack}:{name}", page["name"]),
                "name": page["name"],
                "type": "text",
                "title": {"show": True, "level": 1},
                "text": {"format": 1, "content": page["content"]},
                "sort": (index + 1) * 100000,
                "flags": SEEDED,
            }
            for index, page in enumerate(pages)
        ],
        "flags": SEEDED,
    }


# Ícones específicos já existentes no sistema (assets/icons); o resto usa os ícones gerados por categoria.
ICON_OVERRIDES = {
    "armas": {
        "Alabarda": "halberd.svg", "Bastão": "bo.svg", "Chicote": "whip.svg", "Corrente": "harpoon-chain.svg",
        "Escudo": "attached-shield.svg", "Espada": "broadsword.svg", "Espada de Energia": "sword-hilt.svg",
        "Espada Curta": "gladius.svg", "Espada Grande": "two-handed-sword.svg", "Faca de Combate": "bowie-knife.svg",
        "Foice": "kusarigama.svg", "Foice Grande": "scythe.svg", "Garras": "barbed-nails.svg", "Katana": "katana.svg",
        "Machado": "battered-axe.svg", "Machado Grande": "battle-axe.svg", "Mangual": "flail.svg", "Martelo": "flat-hammer.svg",
        "Martelo Grande": "war-pick.svg", "Rapieira": "stiletto.svg", "Soqueira": "brass-knuckles.svg", "Tonfa": "baseball-bat.svg",
        "Arco": "bow-arrow.svg", "Bazuca": "panzerfaust.svg", "Canhão": "cannon-shot.svg", "Canhão de Mão": "revolver.svg",
        "Escopeta": "sawed-off-shotgun.svg", "Metralhadora": "machine-gun.svg", "Pistola": "colt-m1911.svg",
        "Rifle de Assalto": "ak47.svg", "Sniper": "lee-enfield.svg", "Shuriken": "sharp-shuriken.svg",
    },
    "explosivos": {
        "Bomba Corrosiva": "molotov.svg", "Granada": "grenade.svg", "Granada de Fumaça": "smoke-bomb.svg",
        "Granada de Gás": "gas-mask.svg", "Granada de Luz": "flash-grenade.svg",
    },
    "equipamentos": {
        "Algemas": "handcuffs.svg", "Analisador de Poder": "samus-helmet.svg", "Antídoto": "remedy.svg",
        "Chá de Ervas": "teapot-leaves.svg", "Corda": "rope-coil.svg", "Kit de Arrombamento": "lockpicks.svg",
        "Kit de Construção": "soldering-iron.svg", "Kit de Escalada": "mountain-climbing.svg", "Kit de Mergulho": "scuba-mask.svg",
        "Kit de Primeiro Socorros": "first-aid-kit.svg", "Kit de Viagem": "camping-tent.svg", "Lanche": "noodles.svg",
        "Manual de Instrução": "book-pile.svg", "Máscara de Gás": "gas-mask.svg", "Mochila": "backpack.svg",
        "Munição": "ammo-box.svg", "Óculos de Visão Noturna": "protection-glasses.svg", "Proteção de Ouvido": "headphones.svg",
        "Roupa Camuflada": "cloak.svg", "Roupa de Inverno": "eskimo.svg", "Roupa Social": "top-hat.svg",
        "Sensor de Movimento": "movement-sensor.svg", "Smartphone": "smartphone.svg", "Temporizador": "round-knob.svg",
    },
    "efeitos-de-categoria": {
        "Condição (Atordoado)": "atordoado.png", "Condição (Desprotegido)": "desprotegido.png", "Condição (Dormindo)": "dormindo.png",
        "Condição (Efeito Contínuo)": "continuo-fisico.png", "Condição (Enfraquecido)": "enfraquecido.png",
        "Condição (Lentidão)": "lento.png", "Condição (Marcado)": "marcado.png", "Condição (Medo)": "medo.png",
        "Condição (Cego)": "cego.png", "Condição (Surdo)": "surdo.png", "Condição (Apodrecimento)": "despair.png",
    },
}


def apply_icon_overrides(packs):
    for pack, overrides in ICON_OVERRIDES.items():
        names = {d["name"] for d in packs[pack]}
        unknown = set(overrides) - names
        if unknown:
            raise ValueError(f"ícone para item inexistente em {pack}: {unknown}")
        for doc in packs[pack]:
            if doc["name"] in overrides:
                doc["img"] = f"{ICON}/{overrides[doc['name']]}"


# ---------------------------------------------------------------- principal


def main(book_path):
    lines = clean(load_lines(book_path))
    trait_html = trait_descriptions(lines)
    condition_pages, conditions_html = conditions(lines)

    packs = {
        "armas": weapons(lines, trait_html) + improvised_weapons(lines, trait_html),
        "explosivos": explosives(lines),
        "equipamentos": general_items(lines),
        "veiculos": vehicles(lines),
        "venenos": poisons(lines),
        "vantagens": feats(lines),
        "artes-marciais": postures(lines) + strikes(lines),
        "efeitos-de-categoria": category_effects(lines, conditions_html),
        "regras": [
            journal("regras", "Condições", [p for p in condition_pages if not p["special"]], f"{ICON}/condicao.svg"),
            journal("regras", "Condições Especiais", [p for p in condition_pages if p["special"]], f"{ICON}/condicao.svg"),
            journal("regras", "Aflições", afflictions(lines), f"{ICON}/aflicao.svg"),
            journal("regras", "Serviços e Custo de Vida", services_and_living(lines), f"{ICON}/equipamento.svg"),
            journal("regras", "Traços de Armas", [{"name": TRAIT_NAMES[k], "content": v} for k, v in trait_html.items()], f"{ICON}/arma-corpo-a-corpo.svg"),
        ],
    }

    apply_icon_overrides(packs)
    os.makedirs(OUT, exist_ok=True)
    summary = {}
    manifest = {"packs": {}}
    for name, docs in packs.items():
        ids = [d["_id"] for d in docs]
        if len(ids) != len(set(ids)):
            raise ValueError(f"IDs repetidos em {name}")
        text = json.dumps(docs, ensure_ascii=False, indent=1)
        with open(os.path.join(OUT, f"{name}.json"), "w", encoding="utf-8") as fh:
            fh.write(text)
        manifest["packs"][name] = {
            "type": "JournalEntry" if name == "regras" else "Item",
            "count": len(docs),
            "hash": hashlib.sha1(text.encode("utf-8")).hexdigest()[:12],
        }
        summary[name] = len(docs)
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "book", "livro.txt"))
