# LunaBook Deployment Guide 🚀

## 🌐 GitHub Repository
**Repository:** https://github.com/puneeth24-pk/luna.git

## 📦 Quick Setup

### Option 1: Clone from GitHub
```bash
git clone https://github.com/puneeth24-pk/luna.git
cd luna
pip install -r requirements.txt
python main.py
```

### Option 2: Download ZIP
1. Go to https://github.com/puneeth24-pk/luna.git
2. Click "Code" → "Download ZIP"
3. Extract and run:
```bash
cd luna
pip install -r requirements.txt
python main.py
```

## ☁️ Cloud Deployment

### Render Deployment
1. **Fork Repository** on GitHub
2. **Connect to Render:**
   - Go to [render.com](https://render.com)
   - Connect GitHub account
   - Select `luna` repository
3. **Deploy Settings:**
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `python main.py`
   - Environment: Python 3
4. **Deploy** and get public URL

### Heroku Deployment
```bash
# Install Heroku CLI
heroku create your-lunabook-app
git push heroku main
```

### Railway Deployment
1. Connect GitHub repository to Railway
2. Auto-deploys from `main` branch
3. Get public URL

## 📱 Mobile Access

### Same Network
```bash
# Run locally
python main.py

# Access from phone on same WiFi
http://YOUR_IP_ADDRESS:8000
```

### Public Access
Deploy on cloud platform and share the public URL.

## 🔧 Environment Setup

### Virtual Environment (Recommended)
```bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
python main.py
```

### Docker (Optional)
```dockerfile
FROM python:3.9
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
EXPOSE 8000
CMD ["python", "main.py"]
```

## 🎯 Usage Examples

### For Students
```bash
# Clone and run locally for exams
git clone https://github.com/puneeth24-pk/luna.git
cd luna
python setup.py  # Auto-install packages
python main.py   # Start LunaBook
```

### For Teachers
```bash
# Deploy on cloud for class access
# Students can access via shared URL
# No installation needed for students
```

## 📊 Features Available
- ✅ Offline-first notebook environment
- ✅ AI/ML templates (BFS, DFS, KNN, etc.)
- ✅ CSV dataset upload and analysis
- ✅ .ipynb export/import (Jupyter compatible)
- ✅ Mobile responsive design
- ✅ Auto-save functionality
- ✅ Package installation helper

## 🆘 Support
- **Repository:** https://github.com/puneeth24-pk/luna.git
- **Issues:** Create GitHub issue for bugs
- **Contact:** +91 9391098736

---
**LunaBook** - Your offline-first AI & ML notebook environment! 🌙