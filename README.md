# LunaBook 🌙

A modern, offline-first AI & ML notebook environment for college labs, built with Python, FastAPI, HTML, CSS, and JavaScript.

## Features

### 🎯 Core Capabilities
- **Jupyter/Colab-like Interface**: Familiar notebook experience with executable code cells
- **Offline-First**: Works completely offline for lab exams and local development
- **Auto-Save**: Automatically saves experiments after every cell execution
- **Dual Mode**: Local/offline and cloud deployment support

### 🧪 AI & ML Lab Support
- Pre-installed packages: numpy, pandas, matplotlib, scikit-learn, seaborn
- Ready-made templates for common algorithms:
  - BFS, DFS, A* search algorithms
  - KNN, Decision Tree, Random Forest
  - Naive Bayes, SVM, K-Means
  - Data visualization and preprocessing
- CSV dataset upload and automatic variable creation
- Experiment tracking with metadata

### 💾 Advanced Features
- **Structured Experiment Saving**: Beyond Jupyter's capabilities
- **Template Library**: Pre-built code for common AI/ML tasks
- **Dataset Management**: Easy CSV upload with automatic pandas integration
- **Execution History**: Track all cell executions with timestamps
- **Modern UI**: Clean, responsive interface optimized for productivity

## Quick Start

### Local Development (Offline Mode)

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run LunaBook**
   ```bash
   python main.py
   ```

3. **Open Browser**
   Navigate to `http://localhost:8000`

### Cloud Deployment (Render)

1. **Deploy to Render**
   - Connect your GitHub repository to Render
   - Select "Web Service"
   - Use build command: `pip install -r requirements.txt`
   - Use start command: `python main.py`

2. **Environment Variables**
   - `PORT`: Automatically set by Render
   - No additional configuration needed

## Usage Guide

### Creating Notebooks
1. Click "New Notebook" or use welcome screen
2. Add cells with the "Add Cell" button
3. Write Python code in cells
4. Run cells with Ctrl+Enter or the Run button
5. Notebooks auto-save after each execution

### Using Templates
1. Click "Templates" button
2. Choose from pre-built AI/ML experiments
3. Templates include BFS/DFS, KNN, data visualization, etc.
4. Code is automatically added to your notebook

### Dataset Upload
1. Click "Upload CSV" button
2. Select your CSV file
3. Dataset is automatically loaded as pandas DataFrame
4. Variable name is provided for immediate use

### Keyboard Shortcuts
- `Ctrl + Enter`: Run current cell
- `Shift + Enter`: Run cell and add new cell below

## Architecture

### Backend (FastAPI)
- **Notebook Management**: Create, save, load notebooks
- **Code Execution**: Safe Python code execution with output capture
- **File Handling**: CSV upload and dataset management
- **Template System**: Pre-built experiment templates

### Frontend (HTML/CSS/JS)
- **Modern UI**: Responsive design similar to Jupyter/Colab
- **Real-time Updates**: Live cell execution and output display
- **Modal System**: Templates and upload dialogs
- **Auto-save**: Seamless experiment persistence

### Storage
- **Local Mode**: JSON files in `notebooks/` directory
- **Cloud Mode**: Temporary storage (ephemeral)
- **Datasets**: Stored in `notebooks/datasets/` directory

## File Structure

```
lunabook/
├── main.py              # FastAPI backend server
├── requirements.txt     # Python dependencies
├── README.md           # This file
├── templates/          # HTML templates
│   └── index.html      # Main application template
├── static/             # Frontend assets
│   ├── style.css       # Application styles
│   └── app.js          # Frontend JavaScript
└── notebooks/          # Saved notebooks (auto-created)
    └── datasets/       # Uploaded CSV files
```

## Supported Libraries

All standard AI/ML libraries are pre-installed and available:

- **Data Processing**: numpy, pandas
- **Visualization**: matplotlib, seaborn, plotly
- **Machine Learning**: scikit-learn
- **Web Framework**: FastAPI, uvicorn

## Exam Mode Features

Perfect for college lab exams:
- ✅ Completely offline operation
- ✅ No internet dependencies
- ✅ Local file storage
- ✅ Pre-installed packages
- ✅ Template library for quick starts
- ✅ Auto-save prevents data loss

## Development

### Adding New Templates
Edit the `get_templates()` function in `main.py` to add new experiment templates.

### Customizing UI
Modify `static/style.css` for styling changes and `static/app.js` for functionality updates.

### Extending Backend
Add new API endpoints in `main.py` for additional features.

## License

Open source - feel free to use for educational purposes.

## Support

For issues or questions, check the code comments or create an issue in the repository.

---

**LunaBook** - Making AI & ML education accessible, offline, and efficient! 🚀