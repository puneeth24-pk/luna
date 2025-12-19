# Run: pip install pyinstaller
# Then: python create_exe.py

import os
import subprocess

def create_executable():
    print("Creating LunaBook executable...")
    
    # PyInstaller command
    cmd = [
        'pyinstaller',
        '--onefile',
        '--add-data', 'templates;templates',
        '--add-data', 'static;static',
        '--name', 'LunaBook',
        'main.py'
    ]
    
    try:
        subprocess.run(cmd, check=True)
        print("✅ Executable created in dist/LunaBook.exe")
        print("Share the exe file - others can run directly!")
    except Exception as e:
        print(f"❌ Error: {e}")
        print("Install PyInstaller: pip install pyinstaller")

if __name__ == "__main__":
    create_executable()