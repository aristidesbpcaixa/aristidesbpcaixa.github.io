#!/usr/bin/env python3
"""Copia a página da versão atual para app.html, o endereço fixo que o aplicativo da Meta Horizon Store abre. Rode depois de trocar o carimbo: python3 ferramentas/fazer_app.py"""
import glob, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
p, = glob.glob("kit_blocos_v*.html")
s = open(p, encoding="utf-8").read().replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n<!-- Feito por ferramentas/fazer_app.py. Não mexa aqui: mexa na página com versão no nome. -->\n", 1)
open("app.html", "w", encoding="utf-8").write(s); print(p, "-> app.html")
