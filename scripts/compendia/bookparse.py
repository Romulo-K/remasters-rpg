"""Utilitários para ler o texto do livro (extraído de PDF) e montar descrições em HTML."""
import hashlib
import html
import re
import unicodedata

FOOTER_RE = re.compile(r"REMASTERS RPG · CAPÍTULO|ESPAÇO RESERVADO PARA ILUSTRAÇÃO")
PAGE_RE = re.compile(r"^\s*\d{1,3}\s*$")
UPPER = "A-ZÁÉÍÓÚÂÊÔÃÕÇÜ"


def load_lines(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read().split("\n")


def clean(lines):
    """Remove rodapés, números de página e espaços à direita."""
    out = []
    for line in lines:
        if FOOTER_RE.search(line) or PAGE_RE.match(line):
            continue
        out.append(line.rstrip())
    return out


def slug(text):
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", norm.lower()).strip("-")


def doc_id(pack, name):
    """ID estável de 16 caracteres (o mesmo a cada geração, para manter links)."""
    digest = hashlib.sha1(f"{pack}:{name}".encode()).hexdigest()
    alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    num = int(digest, 16)
    out = ""
    for _ in range(16):
        num, rem = divmod(num, len(alphabet))
        out += alphabet[rem]
    return out


def title_case(text):
    """'ESPADA CURTA' → 'Espada Curta' (mantém preposições minúsculas)."""
    small = {"de", "da", "do", "das", "dos", "e", "a", "o", "em", "na", "no", "com", "para", "por", "à", "ao"}
    words = text.strip().lower().split()
    result = []
    for i, word in enumerate(words):
        parts = word.split("-")
        parts = [p if (i > 0 and p in small) else p[:1].upper() + p[1:] for p in parts]
        result.append("-".join(parts))
    text = " ".join(result)
    return re.sub(r"\b(Ii|Iii|Iv|Vi)\b", lambda m: m.group(0).upper(), text)


LABEL_RE = re.compile(
    r"^(Requisito|Requisitos|Gatilho|Aparências|Categoria|Duração|Frequência|Sucesso Crítico|Sucesso|Falha Crítica|Falha|Rank [DCBAS] \(|Efeito|Especial|Custo)"
)
FIELD_RE = re.compile(r"^(Requisito|Requisitos|Gatilho|Aparências|Categoria|Duração|Frequência|Usos|Traços):")
BULLET_RE = re.compile(r"^\s*[●•▪◦-]\s+")


COLUMN_SPLIT = re.compile(r"\s{3,}")


def _is_table_row(raw):
    cols = [c for c in COLUMN_SPLIT.split(raw.strip()) if c]
    return 2 <= len(cols) <= 3 and len(raw.strip()) < 140 and not BULLET_RE.match(raw)


def to_html(lines):
    """Junta linhas quebradas em parágrafos, listas e tabelas simples, com rótulos em negrito."""
    blocks = []  # (kind, text | rows)
    current = None
    prev_len = 0
    pending_break = False
    for raw in lines:
        line = raw.strip()
        if not line:
            if current:
                pending_break = True
            prev_len = 0
            continue
        if _is_table_row(raw):
            cols = [c.strip() for c in COLUMN_SPLIT.split(line) if c.strip()]
            if current and current[0] == "table":
                current[1].append(cols)
            else:
                if current:
                    blocks.append(current)
                current = ["table", [cols]]
            pending_break = False
            prev_len = len(line)
            continue
        is_bullet = bool(BULLET_RE.match(raw))
        starts_label = bool(LABEL_RE.match(line))
        continues = current is not None and current[0] in ("p", "li") and line[:1].islower() and not is_bullet
        if current is not None and current[0] == "table":
            # Continuação de uma célula (texto quebrado dentro da tabela).
            if not is_bullet and not starts_label and line[:1].islower():
                current[1][-1][-1] += " " + line
                continue
        field_line = current is not None and current[0] == "p" and FIELD_RE.match(current[1]) and (prev_len < 100 or current[1].endswith("."))
        new_para = not continues and (
            current is None
            or pending_break
            or current[0] == "table"
            or field_line
            or is_bullet
            or starts_label
            or (current[0] == "p" and current[1].endswith((".", ":", "!", "?")) and prev_len < 100)
            or (current[0] == "li" and current[1].endswith((".", ";", ":")) and prev_len < 100)
        )
        pending_break = False
        if new_para:
            if current:
                blocks.append(current)
            text = BULLET_RE.sub("", raw).strip() if is_bullet else line
            current = ["li" if is_bullet else "p", text]
        else:
            joiner = "" if current[1].endswith("-") and not current[1].endswith(" -") else " "
            current[1] = current[1] + joiner + line
        prev_len = len(line)
    if current:
        blocks.append(current)

    parts = []
    in_list = False
    for kind, text in blocks:
        if kind == "table":
            if in_list:
                parts.append("</ul>")
                in_list = False
            rows = text
            header = rows[0] if not any(ch.isdigit() for ch in "".join(rows[0])) or rows[0][0] in ("Rank", "Grau") else None
            body_rows = rows[1:] if header else rows
            out = "<table>"
            if header:
                out += "<thead><tr>" + "".join(f"<th>{html.escape(c)}</th>" for c in header) + "</tr></thead>"
            out += "<tbody>" + "".join("<tr>" + "".join(f"<td>{html.escape(c)}</td>" for c in row) + "</tr>" for row in body_rows) + "</tbody></table>"
            parts.append(out)
            continue
        safe = html.escape(text, quote=False)
        safe = re.sub(r"^([^.:]{2,40}?)([.:])\s", lambda m: f"<strong>{m.group(1)}{m.group(2)}</strong> ", safe) if (
            LABEL_RE.match(text) or (kind == "li" and re.match(r"^[" + UPPER + r"][^.:]{1,38}[.:]\s", text))
        ) else safe
        if kind == "li":
            if not in_list:
                parts.append("<ul>")
                in_list = True
            parts.append(f"<li>{safe}</li>")
        else:
            if in_list:
                parts.append("</ul>")
                in_list = False
            parts.append(f"<p>{safe}</p>")
    if in_list:
        parts.append("</ul>")
    return "".join(parts)


def section(lines, start_pattern, end_pattern, start_at=0):
    """Linhas entre o título inicial (exato) e o próximo título final."""
    start = None
    for i in range(start_at, len(lines)):
        if re.match(start_pattern, lines[i]):
            start = i + 1
            break
    if start is None:
        raise ValueError(f"seção não encontrada: {start_pattern}")
    for j in range(start, len(lines)):
        if re.match(end_pattern, lines[j]):
            return lines[start:j], j
    return lines[start:], len(lines)


def split_entries(lines, header_re):
    """Divide em entradas por um regex de título; devolve (match, corpo)."""
    entries = []
    current = None
    for line in lines:
        m = header_re.match(line)
        if m:
            if current:
                entries.append(current)
            current = [m, []]
        elif current:
            current[1].append(line)
    if current:
        entries.append(current)
    return entries
