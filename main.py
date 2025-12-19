import os
import json
import uuid
import sys
import io
import traceback
from datetime import datetime
from typing import Dict, List, Any
from contextlib import redirect_stdout, redirect_stderr

from fastapi import FastAPI, Request, HTTPException, UploadFile, File
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import uvicorn

# Global execution context for maintaining state between cells
GLOBAL_CONTEXT = {}
NOTEBOOKS_DIR = "notebooks"
STATIC_DIR = "static"
TEMPLATES_DIR = "templates"

# Ensure directories exist
os.makedirs(NOTEBOOKS_DIR, exist_ok=True)
os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(TEMPLATES_DIR, exist_ok=True)

app = FastAPI(title="LunaBook", description="Offline-first AI & ML Notebook Environment")

# Mount static files and templates
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
templates = Jinja2Templates(directory=TEMPLATES_DIR)

class NotebookManager:
    def __init__(self):
        self.current_notebook = None
        self.notebooks = {}
    
    def create_notebook(self, name: str = None) -> str:
        notebook_id = str(uuid.uuid4())
        if not name:
            name = f"Untitled-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
        
        notebook = {
            "id": notebook_id,
            "name": name,
            "created_at": datetime.now().isoformat(),
            "cells": [],
            "metadata": {
                "algorithm": "",
                "dataset": "",
                "parameters": {},
                "accuracy": "",
                "execution_count": 0
            }
        }
        
        self.notebooks[notebook_id] = notebook
        self.current_notebook = notebook_id
        self.save_notebook(notebook_id)
        return notebook_id
    
    def save_notebook(self, notebook_id: str):
        if notebook_id in self.notebooks:
            filepath = os.path.join(NOTEBOOKS_DIR, f"{notebook_id}.json")
            with open(filepath, 'w') as f:
                json.dump(self.notebooks[notebook_id], f, indent=2)
    
    def load_notebook(self, notebook_id: str):
        filepath = os.path.join(NOTEBOOKS_DIR, f"{notebook_id}.json")
        if os.path.exists(filepath):
            with open(filepath, 'r') as f:
                notebook = json.load(f)
                self.notebooks[notebook_id] = notebook
                return notebook
        return None
    
    def list_notebooks(self) -> List[Dict]:
        notebooks = []
        for filename in os.listdir(NOTEBOOKS_DIR):
            if filename.endswith('.json'):
                notebook_id = filename[:-5]
                notebook = self.load_notebook(notebook_id)
                if notebook:
                    notebooks.append({
                        "id": notebook_id,
                        "name": notebook["name"],
                        "created_at": notebook["created_at"],
                        "cell_count": len(notebook["cells"])
                    })
        return sorted(notebooks, key=lambda x: x["created_at"], reverse=True)

notebook_manager = NotebookManager()

class CodeExecutor:
    def __init__(self):
        self.setup_environment()
    
    def setup_environment(self):
        """Pre-import common libraries"""
        global GLOBAL_CONTEXT
        exec("""
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.svm import SVC
from sklearn.cluster import KMeans
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.preprocessing import StandardScaler, LabelEncoder
import warnings
warnings.filterwarnings('ignore')
plt.style.use('default')
        """, GLOBAL_CONTEXT)
    
    def execute_code(self, code: str) -> Dict[str, Any]:
        """Execute code and capture output, errors, and plots"""
        global GLOBAL_CONTEXT
        
        result = {
            "success": True,
            "output": "",
            "error": "",
            "plots": [],
            "execution_time": 0
        }
        
        if not code.strip():
            return result
        
        start_time = datetime.now()
        
        # Capture stdout and stderr
        old_stdout = sys.stdout
        old_stderr = sys.stderr
        stdout_capture = io.StringIO()
        stderr_capture = io.StringIO()
        
        try:
            # Redirect output streams
            sys.stdout = stdout_capture
            sys.stderr = stderr_capture
            
            # Execute the code
            exec(code, GLOBAL_CONTEXT)
            
            # Capture any matplotlib plots
            try:
                import matplotlib.pyplot as plt
                if plt.get_fignums():
                    plot_data = []
                    for fig_num in plt.get_fignums():
                        plot_data.append(f"📊 Plot {fig_num} displayed")
                    result["plots"] = plot_data
                    # Don't close plots automatically - let them display
            except ImportError:
                pass
            
        except Exception as e:
            result["success"] = False
            error_msg = f"{type(e).__name__}: {str(e)}"
            
            # Add more context for common errors
            if "NameError" in error_msg:
                error_msg += "\n💡 Tip: Make sure variables are defined or datasets are uploaded"
            elif "ModuleNotFoundError" in error_msg:
                error_msg += "\n💡 Tip: Install the missing package using Install Packages button"
            elif "FileNotFoundError" in error_msg:
                error_msg += "\n💡 Tip: Upload the file using Upload CSV button"
            
            result["error"] = error_msg
        
        finally:
            # Restore stdout and stderr
            sys.stdout = old_stdout
            sys.stderr = old_stderr
            
            # Get captured output
            output = stdout_capture.getvalue()
            stderr_output = stderr_capture.getvalue()
            
            result["output"] = output
            if stderr_output and result["success"]:
                result["output"] += "\n" + stderr_output
            
            result["execution_time"] = (datetime.now() - start_time).total_seconds()
        
        return result

code_executor = CodeExecutor()

@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/api/notebooks")
async def create_notebook():
    notebook_id = notebook_manager.create_notebook()
    return {"notebook_id": notebook_id}

@app.get("/api/notebooks")
async def list_notebooks():
    return {"notebooks": notebook_manager.list_notebooks()}

@app.get("/api/notebooks/{notebook_id}")
async def get_notebook(notebook_id: str):
    notebook = notebook_manager.load_notebook(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")
    return notebook

@app.post("/api/notebooks/{notebook_id}/execute")
async def execute_cell(notebook_id: str, request: Request):
    data = await request.json()
    code = data.get("code", "")
    
    # Load notebook
    notebook = notebook_manager.load_notebook(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")
    
    # Execute code
    result = code_executor.execute_code(code)
    
    # Create new cell
    cell = {
        "id": str(uuid.uuid4()),
        "code": code,
        "output": result["output"],
        "error": result["error"],
        "plots": result["plots"],
        "execution_count": notebook["metadata"]["execution_count"] + 1,
        "timestamp": datetime.now().isoformat(),
        "execution_time": result["execution_time"]
    }
    
    # Add cell to notebook
    notebook["cells"].append(cell)
    notebook["metadata"]["execution_count"] += 1
    
    # Auto-save notebook
    notebook_manager.notebooks[notebook_id] = notebook
    notebook_manager.save_notebook(notebook_id)
    
    return {"cell": cell, "success": result["success"]}

@app.post("/api/notebooks/{notebook_id}/upload")
async def upload_dataset(notebook_id: str, file: UploadFile = File(...)):
    """Upload CSV dataset"""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    
    # Save uploaded file
    upload_dir = os.path.join(NOTEBOOKS_DIR, "datasets")
    os.makedirs(upload_dir, exist_ok=True)
    
    file_path = os.path.join(upload_dir, file.filename)
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    # Load dataset into global context
    global GLOBAL_CONTEXT
    try:
        import pandas as pd
        
        # Handle different file types
        if file.filename.endswith('.csv'):
            df = pd.read_csv(file_path)
        elif file.filename.endswith('.xlsx'):
            df = pd.read_excel(file_path)
        elif file.filename.endswith('.json'):
            df = pd.read_json(file_path)
        else:
            return {"success": False, "error": "Unsupported file format"}
        
        # Create variable name
        base_name = file.filename.split('.')[0]
        variable_name = f"dataset_{base_name}"
        
        # Store in global context
        GLOBAL_CONTEXT[variable_name] = df
        
        # Also store with simple name for easier access
        GLOBAL_CONTEXT[base_name] = df
        
        return {
            "success": True,
            "filename": file.filename,
            "shape": df.shape,
            "columns": df.columns.tolist(),
            "variable_name": variable_name,
            "simple_name": base_name
        }
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.get("/api/notebooks/{notebook_id}/export/ipynb")
async def export_ipynb(notebook_id: str):
    """Export notebook as Jupyter .ipynb format"""
    notebook = notebook_manager.load_notebook(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")
    
    # Convert to Jupyter format
    ipynb = {
        "cells": [
            {
                "cell_type": "code",
                "execution_count": cell.get("execution_count"),
                "metadata": {},
                "outputs": [
                    {
                        "name": "stdout",
                        "output_type": "stream",
                        "text": [cell.get("error") or cell.get("output", "")]
                    }
                ] if cell.get("output") or cell.get("error") else [],
                "source": [cell.get("code", "")]
            }
            for cell in notebook.get("cells", [])
        ],
        "metadata": {
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3"
            },
            "language_info": {
                "name": "python",
                "version": "3.8.0"
            }
        },
        "nbformat": 4,
        "nbformat_minor": 4
    }
    
    return JSONResponse(content=ipynb)

@app.get("/api/templates")
async def get_templates():
    """Get pre-made experiment templates"""
    templates = {
        "bfs_dfs": {
            "name": "BFS & DFS Search",
            "code": """# BFS and DFS Implementation
from collections import deque

def bfs(graph, start, goal):
    visited = set()
    queue = deque([(start, [start])])
    
    while queue:
        node, path = queue.popleft()
        if node == goal:
            return path
        
        if node not in visited:
            visited.add(node)
            for neighbor in graph.get(node, []):
                if neighbor not in visited:
                    queue.append((neighbor, path + [neighbor]))
    return None

def dfs(graph, start, goal, visited=None, path=None):
    if visited is None:
        visited = set()
    if path is None:
        path = [start]
    
    if start == goal:
        return path
    
    visited.add(start)
    for neighbor in graph.get(start, []):
        if neighbor not in visited:
            result = dfs(graph, neighbor, goal, visited, path + [neighbor])
            if result:
                return result
    return None

# Example graph
graph = {
    'A': ['B', 'C'],
    'B': ['D', 'E'],
    'C': ['F'],
    'D': [],
    'E': ['F'],
    'F': []
}

print("BFS path from A to F:", bfs(graph, 'A', 'F'))
print("DFS path from A to F:", dfs(graph, 'A', 'F'))"""
        },
        "knn_classifier": {
            "name": "K-Nearest Neighbors",
            "code": """# K-Nearest Neighbors Classification
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score, classification_report

# Load dataset
iris = load_iris()
X, y = iris.data, iris.target

# Split data
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)

# Create and train KNN classifier
knn = KNeighborsClassifier(n_neighbors=3)
knn.fit(X_train, y_train)

# Make predictions
y_pred = knn.predict(X_test)

# Calculate accuracy
accuracy = accuracy_score(y_test, y_pred)
print(f"KNN Accuracy: {accuracy:.4f}")
print("\\nClassification Report:")
print(classification_report(y_test, y_pred, target_names=iris.target_names))"""
        },
        "data_visualization": {
            "name": "Data Visualization",
            "code": """# Data Visualization Examples
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

# Generate sample data
np.random.seed(42)
data = {
    'x': np.random.randn(100),
    'y': np.random.randn(100),
    'category': np.random.choice(['A', 'B', 'C'], 100)
}
df = pd.DataFrame(data)

# Create subplots
fig, axes = plt.subplots(2, 2, figsize=(12, 10))

# Scatter plot
axes[0, 0].scatter(df['x'], df['y'], c=df['category'].astype('category').cat.codes, alpha=0.6)
axes[0, 0].set_title('Scatter Plot')
axes[0, 0].set_xlabel('X values')
axes[0, 0].set_ylabel('Y values')

# Histogram
axes[0, 1].hist(df['x'], bins=20, alpha=0.7, color='skyblue')
axes[0, 1].set_title('Histogram of X')
axes[0, 1].set_xlabel('X values')
axes[0, 1].set_ylabel('Frequency')

# Bar plot
category_counts = df['category'].value_counts()
axes[1, 0].bar(category_counts.index, category_counts.values, color=['red', 'green', 'blue'])
axes[1, 0].set_title('Category Distribution')
axes[1, 0].set_xlabel('Category')
axes[1, 0].set_ylabel('Count')

# Line plot
x_line = np.linspace(-3, 3, 100)
y_line = x_line ** 2
axes[1, 1].plot(x_line, y_line, 'r-', linewidth=2)
axes[1, 1].set_title('Quadratic Function')
axes[1, 1].set_xlabel('X')
axes[1, 1].set_ylabel('Y')

plt.tight_layout()
plt.show()

print("Visualization complete!")
print(f"Dataset shape: {df.shape}")
print(f"Categories: {df['category'].unique()}")"""
        },
        "richest_analysis": {
            "name": "Richest People Analysis",
            "code": """# Richest People Data Analysis
import pandas as pd
import matplotlib.pyplot as plt

# Load dataset (upload richest.csv first)
# data = pd.read_csv("richest.csv")
# Or use uploaded dataset variable:
# data = dataset_richest  # if you uploaded richest.csv

# For demo, create sample data
data = pd.DataFrame({
    'Name': ['Elon Musk', 'Jeff Bezos', 'Bill Gates', 'Warren Buffett', 'Larry Page'],
    'NetWorth': [219, 171, 128, 118, 111],
    'Country': ['USA', 'USA', 'USA', 'USA', 'USA'],
    'Industry': ['Technology', 'Technology', 'Technology', 'Finance', 'Technology']
})

print("Full Dataset:")
print(data)
print()

# Top 5 richest people
top5 = data.sort_values(by='NetWorth', ascending=False).head(5)
print("Top 5 Richest People:")
print(top5)
print()

# Country count
country_count = data['Country'].value_counts()
print("Country-wise count:")
print(country_count)
print()

# Industry-wise total net worth
industry_wealth = data.groupby('Industry')['NetWorth'].sum()
print("Industry-wise wealth:")
print(industry_wealth)
print()

# -------- GRAPH 1: Top 5 Richest People --------
plt.figure(figsize=(10, 6))
plt.bar(top5['Name'], top5['NetWorth'], color='skyblue')
plt.xlabel("Person")
plt.ylabel("Net Worth (Billion USD)")
plt.title("Top 5 Richest People")
plt.xticks(rotation=45)
plt.tight_layout()
plt.show()

# -------- GRAPH 2: Country-wise Billionaires --------
plt.figure(figsize=(10, 6))
plt.bar(country_count.index, country_count.values, color='lightgreen')
plt.xlabel("Country")
plt.ylabel("Number of Billionaires")
plt.title("Country-wise Billionaires")
plt.tight_layout()
plt.show()

# -------- GRAPH 3: Industry-wise Wealth --------
plt.figure(figsize=(8, 8))
plt.pie(industry_wealth.values, labels=industry_wealth.index, autopct='%1.1f%%', startangle=90)
plt.title("Industry-wise Wealth Distribution")
plt.show()

print("Analysis complete!")"""
        }
    }
    return {"templates": templates}

@app.get("/api/datasets")
async def list_datasets():
    """List available datasets"""
    datasets = []
    upload_dir = os.path.join(NOTEBOOKS_DIR, "datasets")
    
    if os.path.exists(upload_dir):
        for filename in os.listdir(upload_dir):
            if filename.endswith(('.csv', '.xlsx', '.json')):
                variable_name = f"dataset_{filename.split('.')[0]}"
                datasets.append({
                    "filename": filename,
                    "variable": variable_name,
                    "path": os.path.join(upload_dir, filename)
                })
    
    return datasets

@app.post("/api/notebooks/{notebook_id}/share")
async def share_notebook(notebook_id: str):
    """Generate shareable link for notebook"""
    notebook = notebook_manager.load_notebook(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")
    
    # In a real app, you'd generate a unique share ID and store it
    share_id = f"share_{notebook_id[:8]}"
    return {
        "share_id": share_id,
        "share_url": f"/shared/{share_id}",
        "notebook": notebook
    }

@app.get("/shared/{share_id}")
async def view_shared_notebook(share_id: str, request: Request):
    """View shared notebook (read-only)"""
    # Extract notebook_id from share_id
    notebook_id = share_id.replace("share_", "")
    
    # Find notebook by partial ID
    for filename in os.listdir(NOTEBOOKS_DIR):
        if filename.startswith(notebook_id) and filename.endswith('.json'):
            full_notebook_id = filename[:-5]
            notebook = notebook_manager.load_notebook(full_notebook_id)
            if notebook:
                return templates.TemplateResponse("shared.html", {
                    "request": request,
                    "notebook": notebook,
                    "readonly": True
                })
    
    raise HTTPException(status_code=404, detail="Shared notebook not found")

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"\n🌙 LunaBook starting on:")
    print(f"   Local: http://localhost:{port}")
    print(f"   Network: http://0.0.0.0:{port}")
    print("📚 Share with others on same WiFi/network")
    print("✨ Features: Templates, CSV upload, Auto-save, Sharing")
    uvicorn.run(app, host="0.0.0.0", port=port)