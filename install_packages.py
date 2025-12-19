import subprocess
import sys

def install_packages():
    packages = [
        'fastapi',
        'uvicorn', 
        'python-multipart',
        'jinja2',
        'numpy',
        'pandas',
        'matplotlib',
        'scikit-learn',
        'seaborn'
    ]
    
    print("Installing LunaBook packages...")
    
    for package in packages:
        try:
            print(f"Installing {package}...")
            subprocess.check_call([sys.executable, '-m', 'pip', 'install', package])
            print(f"✅ {package} installed successfully")
        except Exception as e:
            print(f"❌ Failed to install {package}: {e}")
    
    print("\n🎉 Installation complete! Run: python main.py")

if __name__ == "__main__":
    install_packages()