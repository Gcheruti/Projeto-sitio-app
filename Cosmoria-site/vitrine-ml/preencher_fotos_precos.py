#!/usr/bin/env python3
"""Preenche foto_url, preco_reais e preco_original_reais a partir das páginas
públicas do Mercado Livre. Só biblioteca padrão.

Uso: python3 preencher_fotos_precos.py [entrada.csv] [saida.csv]
"""
import csv
import gzip
import html
import json
import random
import re
import sys
import time
import urllib.error
import urllib.request
import zlib
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ENTRADA = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI / "fotos-precos-para-preencher.csv"
SAIDA = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "fotos-precos-preenchido.csv"
MOTIVOS = AQUI / "fotos-precos-falhas.txt"

HEADERS = {
    "User-Agent": ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                   "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5",
    "Accept-Encoding": "gzip, deflate",
}


def baixar(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as r:  # segue redirecionamentos
        dados = r.read()
        enc = (r.headers.get("Content-Encoding") or "").lower()
        if enc == "gzip":
            dados = gzip.decompress(dados)
        elif enc == "deflate":
            dados = zlib.decompress(dados)
        return r.geturl(), dados.decode("utf-8", errors="replace")


def meta(doc, chave, valor):
    # aceita qualquer ordem de atributos
    for tag in re.findall(r"<meta\b[^>]*>", doc, re.I):
        if re.search(r'\b%s\s*=\s*["\']%s["\']' % (chave, re.escape(valor)), tag, re.I):
            m = re.search(r'\bcontent\s*=\s*["\']([^"\']*)["\']', tag, re.I)
            if m:
                return html.unescape(m.group(1)).strip()
    return ""


def jsonld(doc):
    objs = []
    for bloco in re.findall(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
                            doc, re.I | re.S):
        try:
            d = json.loads(bloco.strip())
        except Exception:
            continue
        pilha = [d]
        while pilha:
            x = pilha.pop()
            if isinstance(x, list):
                pilha.extend(x)
            elif isinstance(x, dict):
                objs.append(x)
                if "@graph" in x:
                    pilha.append(x["@graph"])
    return objs


def preco_num(v):
    if v in (None, ""):
        return ""
    try:
        return "%.2f" % float(str(v).replace(",", "."))
    except ValueError:
        return ""


def extrair(doc):
    lds = jsonld(doc)
    foto = meta(doc, "property", "og:image")
    if not foto:
        for o in lds:
            img = o.get("image")
            if isinstance(img, list) and img:
                img = img[0]
            if isinstance(img, dict):
                img = img.get("url")
            if isinstance(img, str) and img:
                foto = img
                break
    if foto.startswith("http://"):
        foto = "https://" + foto[len("http://"):]

    preco = preco_num(meta(doc, "itemprop", "price"))
    if not preco:
        for o in lds:
            ofs = o.get("offers")
            if isinstance(ofs, list) and ofs:
                ofs = ofs[0]
            if isinstance(ofs, dict):
                preco = preco_num(ofs.get("price") or ofs.get("lowPrice"))
                if preco:
                    break

    original = ""
    m = re.search(r'<s\b[^>]*class="[^"]*andes-money-amount--previous[^"]*"[^>]*>(.*?)</s>', doc, re.S)
    if m:
        bloco = m.group(1)
        fr = re.search(r'andes-money-amount__fraction[^>]*>([^<]+)<', bloco)
        ct = re.search(r'andes-money-amount__cents[^>]*>([^<]+)<', bloco)
        if fr:
            inteiro = re.sub(r"\D", "", fr.group(1))
            cent = re.sub(r"\D", "", ct.group(1)) if ct else "00"
            original = "%s.%s" % (inteiro, cent.ljust(2, "0")[:2])
    return foto, preco, original


def main():
    with ENTRADA.open(encoding="utf-8", newline="") as f:
        linhas = list(csv.DictReader(f))
    campos = ["id", "nome", "link", "foto_url", "preco_reais", "preco_original_reais"]
    falhas = []
    for i, ln in enumerate(linhas):
        if i:
            time.sleep(random.uniform(1, 2))
        motivo = ""
        try:
            final, doc = baixar(ln["link"])
            foto, preco, orig = extrair(doc)
            ln["foto_url"], ln["preco_reais"], ln["preco_original_reais"] = foto, preco, orig
            baixo = doc.lower()
            if not foto and not preco:
                if "captcha" in baixo or "account-verification" in final or "/gz/" in final:
                    motivo = "captcha/verificação (url final: %s)" % final
                else:
                    motivo = "página sem og:image nem preço (url final: %s)" % final
            elif not foto:
                motivo = "sem foto"
            elif not preco:
                motivo = "sem preço (url final: %s)" % final
        except urllib.error.HTTPError as e:
            motivo = "HTTP %s" % e.code
        except Exception as e:
            motivo = "%s: %s" % (type(e).__name__, e)
        if motivo:
            falhas.append((ln["id"], ln["nome"], motivo))
        print(ln["id"], ln["preco_reais"] or "-", ln["preco_original_reais"] or "-",
              (ln["foto_url"] or "-")[:70], motivo, flush=True)

    with SAIDA.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        for ln in linhas:
            w.writerow({k: ln.get(k, "") for k in campos})
    MOTIVOS.write_text("".join("%s\t%s\t%s\n" % x for x in falhas), encoding="utf-8")
    print("\nFalhas: %d de %d" % (len(falhas), len(linhas)))


if __name__ == "__main__":
    main()
