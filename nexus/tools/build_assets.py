"""Regenera todos los personajes y animaciones. Requiere: pip install numpy scipy pillow bpy; npm i"""
import subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
d = os.path.dirname(os.path.abspath(__file__)); N = ['helion', 'tempest', 'coloso', 'eco_soldado', 'eco_vigia', 'eco_bruto', 'custodio']
subprocess.run([sys.executable, f'{d}/animations.py'], check=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(lambda n: subprocess.run([sys.executable, f'{d}/heroes.py', n], check=True), N))
