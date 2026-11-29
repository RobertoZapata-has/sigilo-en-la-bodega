"""Empaqueta una carpeta de .glb en un .js (window.<VAR> = {nombre: base64}).
Uso: python3 tools/pack_kit.py assets/modelos/playa docs/playa_model.js KIT_PLAYA"""
import sys, json, base64
from pathlib import Path
src, out, var = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
kit = {p.stem: base64.b64encode(p.read_bytes()).decode() for p in sorted(src.glob('*.glb'))}
out.write_text('window.%s = %s;\n' % (var, json.dumps(kit)), encoding='utf-8')
print(out, len(kit), 'piezas', out.stat().st_size // 1024, 'KB')
