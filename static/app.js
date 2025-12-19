// LunaBook Frontend JavaScript

class LunaBook {
    constructor() {
        this.currentNotebook = null;
        this.cells = [];
        this.executionCount = 0;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadNotebooks();
        this.loadTemplates();
    }

    setupEventListeners() {
        // Header buttons
        document.getElementById('newNotebookBtn').addEventListener('click', () => this.createNewNotebook());
        document.getElementById('templatesBtn').addEventListener('click', () => this.showTemplates());
        document.getElementById('uploadBtn').addEventListener('click', () => this.showUploadModal());
        document.getElementById('shareBtn').addEventListener('click', () => this.showShareModal());
        document.getElementById('helpBtn').addEventListener('click', () => this.showHelpModal());
        document.getElementById('installBtn').addEventListener('click', () => this.showInstallModal());
        
        // Toggle buttons
        document.getElementById('toggleHistoryBtn').addEventListener('click', () => this.toggleSection('notebooksList', 'toggleHistoryBtn'));
        document.getElementById('toggleContactBtn').addEventListener('click', () => this.toggleSection('contactCard', 'toggleContactBtn'));
        document.getElementById('toggleEnvBtn').addEventListener('click', () => this.toggleSection('environmentInfo', 'toggleEnvBtn'));
        
        // Mobile menu
        document.getElementById('mobileMenuBtn').addEventListener('click', () => this.toggleMobileMenu());
        
        // Show mobile menu button on small screens
        this.checkMobileView();
        window.addEventListener('resize', () => this.checkMobileView());
        document.getElementById('importInput').addEventListener('change', (e) => this.importNotebook(e));

        // Cell control buttons
        document.getElementById('addCellBtn').addEventListener('click', () => this.addCell());
        document.getElementById('addMarkdownBtn').addEventListener('click', () => this.addMarkdownCell());
        document.getElementById('runAllBtn').addEventListener('click', () => this.runAllCells());
        document.getElementById('clearAllBtn').addEventListener('click', () => this.clearAllOutputs());

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });

        // File upload
        document.getElementById('fileInput').addEventListener('change', (e) => this.handleFileUpload(e));
        
        // Load datasets when upload modal opens
        document.getElementById('uploadBtn').addEventListener('click', () => {
            this.showUploadModal();
            this.loadAvailableDatasets();
        });
        
        // Test backend connection
        this.testConnection();

        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });
    }

    async createNewNotebook(name = null) {
        try {
            const response = await fetch('/api/notebooks', {
                method: 'POST'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            // Clear current state
            this.currentNotebook = data.notebook_id;
            this.cells = [];
            
            // Clear the UI
            const container = document.getElementById('cellsContainer');
            container.innerHTML = '';
            
            // Show notebook and add first cell
            this.showNotebook();
            this.addCell();
            this.loadNotebooks();
            this.updateCellCount();
            this.updateStatus('New notebook created', 'ready');
            
            // Update title
            document.getElementById('notebookTitle').value = 'Untitled Notebook';
            
            return data.notebook_id;
        } catch (error) {
            this.updateStatus('Error creating notebook', 'error');
            console.error('Error:', error);
        }
    }
    
    async saveCurrentNotebook() {
        if (!this.currentNotebook) return;
        
        try {
            // This will be handled by auto-save, but we can add explicit save here if needed
            this.updateStatus('Notebook saved', 'ready');
        } catch (error) {
            console.error('Save error:', error);
        }
    }

    async loadNotebooks() {
        try {
            const response = await fetch('/api/notebooks');
            const data = await response.json();
            this.renderNotebooksList(data.notebooks);
        } catch (error) {
            console.error('Error loading notebooks:', error);
        }
    }

    renderNotebooksList(notebooks) {
        const container = document.getElementById('notebooksList');
        container.innerHTML = '';

        if (notebooks.length === 0) {
            container.innerHTML = '<p style="color: #666; font-size: 14px;">No notebooks yet</p>';
            return;
        }

        notebooks.forEach(notebook => {
            const item = document.createElement('div');
            item.className = 'notebook-item';
            if (notebook.id === this.currentNotebook) {
                item.classList.add('active');
            }

            item.innerHTML = `
                <div class="notebook-name">${notebook.name}</div>
                <div class="notebook-meta">${notebook.cell_count} cells • ${new Date(notebook.created_at).toLocaleDateString()}</div>
            `;

            item.addEventListener('click', () => this.loadNotebook(notebook.id));
            container.appendChild(item);
        });
    }

    async loadNotebook(notebookId) {
        try {
            const response = await fetch(`/api/notebooks/${notebookId}`);
            const notebook = await response.json();
            
            this.currentNotebook = notebookId;
            this.cells = notebook.cells || [];
            this.executionCount = notebook.metadata.execution_count || 0;
            
            this.showNotebook();
            this.renderCells();
            this.loadNotebooks(); // Refresh sidebar
            
            document.getElementById('notebookTitle').value = notebook.name;
            this.updateCellCount();
            this.updateStatus('Notebook loaded', 'ready');
        } catch (error) {
            this.updateStatus('Error loading notebook', 'error');
            console.error('Error:', error);
        }
    }

    showNotebook() {
        document.getElementById('welcomeScreen').style.display = 'none';
        document.getElementById('notebookContainer').style.display = 'block';
    }

    addCell(code = '') {
        const cellId = 'cell_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const cell = {
            id: cellId,
            code: code,
            output: '',
            error: '',
            execution_count: null,
            timestamp: new Date().toISOString()
        };

        this.cells.push(cell);
        this.renderCell(cell);
        this.updateCellCount();

        // Focus on the new cell
        setTimeout(() => {
            const textarea = document.querySelector(`#${cellId} .code-editor`);
            if (textarea) {
                textarea.focus();
                textarea.value = code; // Ensure the code is set
            }
        }, 100);
    }

    renderCells() {
        const container = document.getElementById('cellsContainer');
        container.innerHTML = '';
        this.cells.forEach(cell => {
            this.renderCell(cell);
        });
    }

    renderCell(cell) {
        const container = document.getElementById('cellsContainer');
        
        // Remove existing cell if it exists
        const existingCell = document.getElementById(cell.id);
        if (existingCell) {
            existingCell.remove();
        }
        
        const cellElement = document.createElement('div');
        cellElement.className = 'cell';
        cellElement.id = cell.id;

        const executionText = cell.execution_count ? `[${cell.execution_count}]` : '[ ]';
        const hasOutput = cell.output || cell.error;

        cellElement.innerHTML = `
            <div class="cell-header">
                <span class="cell-number">${executionText}</span>
                <div class="cell-actions">
                    <button class="cell-btn" onclick="lunabook.deleteCell('${cell.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="cell-input">
                <textarea class="code-editor" placeholder="Enter Python code...">${cell.code || ''}</textarea>
                <button class="run-button" onclick="lunabook.runCell('${cell.id}')">
                    <i class="fas fa-play"></i> Run
                </button>
            </div>
            ${hasOutput ? `
                <div class="cell-output">
                    <div class="output-content ${cell.error ? 'output-error' : 'output-success'}">
${cell.error || cell.output}
                    </div>
                </div>
            ` : ''}
        `;

        container.appendChild(cellElement);

        // Add event listener for code changes
        const textarea = cellElement.querySelector('.code-editor');
        textarea.addEventListener('input', (e) => {
            const cellIndex = this.cells.findIndex(c => c.id === cell.id);
            if (cellIndex !== -1) {
                this.cells[cellIndex].code = e.target.value;
            }
        });

        // Add Ctrl+Enter to run cell
        textarea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.runCell(cell.id);
            }
        });
    }

    async runCell(cellId) {
        if (!this.currentNotebook) {
            this.updateStatus('No notebook selected', 'error');
            return;
        }

        const cellElement = document.getElementById(cellId);
        if (!cellElement) {
            console.error('Cell element not found:', cellId);
            return;
        }
        
        const runButton = cellElement.querySelector('.run-button');
        const textarea = cellElement.querySelector('.code-editor');
        
        if (!runButton || !textarea) {
            console.error('Button or textarea not found in cell');
            return;
        }
        
        const code = textarea.value.trim();
        if (!code) {
            this.updateStatus('No code to execute', 'ready');
            return;
        }

        // Update the cell's code in memory
        const cellIndex = this.cells.findIndex(c => c.id === cellId);
        if (cellIndex !== -1) {
            this.cells[cellIndex].code = code;
        }

        // Update UI
        runButton.disabled = true;
        runButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Running';
        this.updateStatus('Executing cell...', 'running');

        try {
            const response = await fetch(`/api/notebooks/${this.currentNotebook}/execute`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                // Update cell with results
                if (cellIndex !== -1) {
                    this.cells[cellIndex].output = result.cell.output || '';
                    this.cells[cellIndex].error = result.cell.error || '';
                    this.cells[cellIndex].execution_count = result.cell.execution_count;
                    this.cells[cellIndex].timestamp = result.cell.timestamp;
                }

                // Re-render only this cell to show output
                this.renderCell(this.cells[cellIndex]);
                this.updateStatus('Cell executed successfully', 'ready');
                
                // Auto-add new cell after successful execution
                setTimeout(() => this.addCell(), 100);
            } else {
                this.updateStatus('Execution failed', 'error');
                console.error('Execution failed:', result);
            }

        } catch (error) {
            this.updateStatus('Execution error', 'error');
            console.error('Execution error:', error);
            
            // Show error in cell
            if (cellIndex !== -1) {
                this.cells[cellIndex].error = `Error: ${error.message}`;
                this.renderCell(this.cells[cellIndex]);
            }
        } finally {
            // Re-enable button
            setTimeout(() => {
                const currentButton = document.getElementById(cellId)?.querySelector('.run-button');
                if (currentButton) {
                    currentButton.disabled = false;
                    currentButton.innerHTML = '<i class="fas fa-play"></i> Run';
                }
            }, 100);
        }
    }

    deleteCell(cellId) {
        if (confirm('Delete this cell?')) {
            this.cells = this.cells.filter(c => c.id !== cellId);
            document.getElementById(cellId).remove();
            this.updateCellCount();
        }
    }

    async loadTemplates() {
        try {
            const response = await fetch('/api/templates');
            const data = await response.json();
            this.templates = data.templates;
        } catch (error) {
            console.error('Error loading templates:', error);
        }
    }

    showTemplates() {
        const modal = document.getElementById('templatesModal');
        const container = document.getElementById('templatesList');
        
        container.innerHTML = '';
        
        if (this.templates) {
            Object.entries(this.templates).forEach(([key, template]) => {
                const item = document.createElement('div');
                item.className = 'template-item';
                item.innerHTML = `
                    <div class="template-name">${template.name}</div>
                    <div class="template-description">Ready-to-use ${template.name.toLowerCase()} implementation</div>
                `;
                
                item.addEventListener('click', () => {
                    this.useTemplate(template);
                    modal.style.display = 'none';
                });
                
                container.appendChild(item);
            });
        }
        
        modal.style.display = 'block';
    }

    useTemplate(template) {
        if (!this.currentNotebook) {
            this.createNewNotebook(template.name).then(() => {
                this.addCell(template.code);
            });
        } else {
            this.addCell(template.code);
        }
    }

    showUploadModal() {
        document.getElementById('uploadModal').style.display = 'block';
        this.loadAvailableDatasets();
    }

    showShareModal() {
        document.getElementById('shareModal').style.display = 'block';
    }
    
    showHelpModal() {
        document.getElementById('helpModal').style.display = 'block';
    }
    
    showInstallModal() {
        document.getElementById('installModal').style.display = 'block';
    }
    
    async installPackages(packages) {
        this.updateStatus('Installing packages...', 'running');
        
        // Create a cell with pip install command
        if (!this.currentNotebook) {
            await this.createNewNotebook('Package Installation');
        }
        
        const installCode = `import subprocess
import sys

# Install packages
packages = '${packages}'
print(f"Installing: {packages}")

try:
    subprocess.check_call([sys.executable, '-m', 'pip', 'install'] + packages.split())
    print("✅ Installation completed successfully!")
    print("You can now import and use these packages.")
except Exception as e:
    print(f"❌ Installation failed: {e}")
    print("Try running: pip install ${packages}")`;
    
        this.addCell(installCode);
        document.getElementById('installModal').style.display = 'none';
        this.updateStatus('Install command added to notebook', 'ready');
    }
    
    installCustomPackage() {
        const packageName = document.getElementById('packageInput').value.trim();
        if (packageName) {
            this.installPackages(packageName);
            document.getElementById('packageInput').value = '';
        }
    }
    
    toggleSection(sectionId, buttonId) {
        const section = document.getElementById(sectionId);
        const button = document.getElementById(buttonId);
        const icon = button.querySelector('i');
        
        if (section.style.display === 'none') {
            section.style.display = 'block';
            icon.className = 'fas fa-eye-slash';
        } else {
            section.style.display = 'none';
            icon.className = 'fas fa-eye';
        }
    }
    
    toggleMobileMenu() {
        const sidebar = document.querySelector('.sidebar');
        sidebar.classList.toggle('mobile-open');
    }
    
    checkMobileView() {
        const mobileBtn = document.getElementById('mobileMenuBtn');
        if (window.innerWidth <= 768) {
            mobileBtn.style.display = 'inline-flex';
        } else {
            mobileBtn.style.display = 'none';
            document.querySelector('.sidebar').classList.remove('mobile-open');
        }
    }

    async downloadIpynb() {
        if (!this.currentNotebook) {
            alert('No notebook to download');
            return;
        }

        try {
            const response = await fetch(`/api/notebooks/${this.currentNotebook}`);
            if (!response.ok) {
                throw new Error('Failed to fetch notebook');
            }
            
            const notebook = await response.json();
            
            // Convert to Jupyter .ipynb format
            const ipynb = {
                "cells": notebook.cells.map(cell => {
                    const outputs = [];
                    
                    if (cell.output && cell.output.trim()) {
                        outputs.push({
                            "output_type": "stream",
                            "name": "stdout",
                            "text": cell.output.split('\n')
                        });
                    }
                    
                    if (cell.error && cell.error.trim()) {
                        outputs.push({
                            "output_type": "error",
                            "ename": "Error",
                            "evalue": cell.error,
                            "traceback": [cell.error]
                        });
                    }
                    
                    return {
                        "cell_type": cell.type === 'markdown' ? 'markdown' : 'code',
                        "execution_count": cell.execution_count || null,
                        "metadata": {},
                        "outputs": outputs,
                        "source": (cell.code || '').split('\n')
                    };
                }),
                "metadata": {
                    "kernelspec": {
                        "display_name": "Python 3",
                        "language": "python",
                        "name": "python3"
                    },
                    "language_info": {
                        "codemirror_mode": {
                            "name": "ipython",
                            "version": 3
                        },
                        "file_extension": ".py",
                        "mimetype": "text/x-python",
                        "name": "python",
                        "nbconvert_exporter": "python",
                        "pygments_lexer": "ipython3",
                        "version": "3.8.0"
                    }
                },
                "nbformat": 4,
                "nbformat_minor": 4
            };
            
            const dataStr = JSON.stringify(ipynb, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `${notebook.name || 'notebook'}.ipynb`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.updateStatus('Notebook downloaded as .ipynb', 'ready');
            document.getElementById('shareModal').style.display = 'none';
        } catch (error) {
            this.updateStatus('Download failed', 'error');
            console.error('Download error:', error);
        }
    }

    async exportToPython() {
        if (!this.currentNotebook) {
            alert('No notebook to export');
            return;
        }

        try {
            const response = await fetch(`/api/notebooks/${this.currentNotebook}`);
            const notebook = await response.json();
            
            let pythonCode = `# ${notebook.name}\n# Generated from LunaBook\n\n`;
            
            notebook.cells.forEach((cell, index) => {
                pythonCode += `# Cell ${index + 1}\n`;
                pythonCode += cell.code + '\n\n';
            });
            
            const dataBlob = new Blob([pythonCode], {type: 'text/plain'});
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `${notebook.name || 'notebook'}.py`;
            link.click();
            
            this.updateStatus('Python file exported', 'ready');
        } catch (error) {
            this.updateStatus('Export failed', 'error');
        }
    }

    async importNotebook(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);
            
            let cells = [];
            let name = file.name.replace(/\.(ipynb|json)$/, '');
            
            // Handle .ipynb format
            if (data.cells && Array.isArray(data.cells)) {
                cells = data.cells.map((cell, index) => ({
                    id: 'cell_' + Date.now() + '_' + index,
                    code: Array.isArray(cell.source) ? cell.source.join('') : cell.source || '',
                    output: cell.outputs && cell.outputs.length > 0 ? 
                           (cell.outputs[0].text ? cell.outputs[0].text.join('') : '') : '',
                    error: '',
                    execution_count: cell.execution_count,
                    timestamp: new Date().toISOString()
                }));
            }
            // Handle LunaBook JSON format
            else if (data.cells) {
                cells = data.cells;
                name = data.name || name;
            }
            
            // Create new notebook with imported data
            await this.createNewNotebook(name + ' (Imported)');
            
            // Load the imported cells
            this.cells = cells;
            this.renderCells();
            this.updateCellCount();
            
            document.getElementById('shareModal').style.display = 'none';
            this.updateStatus('Notebook imported successfully', 'ready');
        } catch (error) {
            this.updateStatus('Import failed - invalid file', 'error');
            console.error('Import error:', error);
        }
    }

    async handleFileUpload(event) {
        const files = event.target.files;
        if (!files.length) return;

        if (!this.currentNotebook) {
            await this.createNewNotebook('Data Analysis');
        }

        const resultDiv = document.getElementById('uploadResult');
        resultDiv.innerHTML = '<p>Uploading files...</p>';
        resultDiv.className = 'upload-result';
        resultDiv.style.display = 'block';

        for (let file of files) {
            const formData = new FormData();
            formData.append('file', file);

            try {
                const response = await fetch(`/api/notebooks/${this.currentNotebook}/upload`, {
                    method: 'POST',
                    body: formData
                });

                const result = await response.json();
                
                if (result.success) {
                    resultDiv.className = 'upload-result success';
                    resultDiv.innerHTML += `
                        <div class="file-result">
                            <h4>✅ ${result.filename} uploaded!</h4>
                            <p><strong>Shape:</strong> ${result.shape[0]} rows × ${result.shape[1]} columns</p>
                            <p><strong>Variable:</strong> <code>${result.variable_name}</code></p>
                        </div>
                    `;
                    
                    // Add exploration cell for each dataset
                    const explorationCode = `# Dataset: ${result.filename}
# Available as: ${result.variable_name} or ${result.simple_name}
data = ${result.simple_name}  # Simple name for easy access

print(f"Dataset: ${result.filename}")
print(f"Shape: {data.shape}")
print(f"Columns: {list(data.columns)}")
print("\nFirst 5 rows:")
print(data.head())
print("\nDataset info:")
print(data.info())
print("\nBasic statistics:")
print(data.describe())`;
                    
                    this.addCell(explorationCode);
                    
                } else {
                    resultDiv.className = 'upload-result error';
                    resultDiv.innerHTML += `<p>❌ ${file.name}: ${result.error}</p>`;
                }
                
            } catch (error) {
                console.error('Upload error:', error);
                resultDiv.className = 'upload-result error';
                resultDiv.innerHTML += `<p>❌ ${file.name}: Network error</p>`;
            }
        }
        
        this.loadAvailableDatasets();
    }
    
    async loadAvailableDatasets() {
        try {
            const response = await fetch('/api/datasets');
            const datasets = await response.json();
            
            const container = document.getElementById('datasetsList');
            if (datasets.length === 0) {
                container.innerHTML = '<p>No datasets uploaded yet</p>';
                return;
            }
            
            container.innerHTML = datasets.map(dataset => `
                <div class="dataset-item" onclick="lunabook.useDataset('${dataset.filename}', '${dataset.variable}')">
                    <i class="fas fa-table"></i>
                    <span>${dataset.filename}</span>
                    <small>${dataset.variable}</small>
                </div>
            `).join('');
            
        } catch (error) {
            console.error('Error loading datasets:', error);
        }
    }
    
    useDataset(filename, variable) {
        const simpleName = filename.split('.')[0];
        const code = `# Using dataset: ${filename}
data = ${simpleName}  # Simple variable name
print(f"Dataset: {filename}")
print(f"Shape: {data.shape}")
print(f"Columns: {list(data.columns)}")
print(data.head())`;
        
        this.addCell(code);
        document.getElementById('uploadModal').style.display = 'none';
    }

    updateStatus(message, type) {
        document.getElementById('statusText').textContent = message;
        const dot = document.getElementById('statusDot');
        dot.className = `status-dot ${type}`;
        
        // Auto-clear status after 3 seconds
        setTimeout(() => {
            if (document.getElementById('statusText').textContent === message) {
                document.getElementById('statusText').textContent = 'Ready';
                dot.className = 'status-dot ready';
            }
        }, 3000);
    }

    updateCellCount() {
        document.getElementById('cellCount').textContent = `${this.cells.length} cells`;
        document.getElementById('lastSaved').textContent = 'Auto-saved';
    }
    
    async testConnection() {
        try {
            const response = await fetch('/api/notebooks');
            if (response.ok) {
                this.updateStatus('Connected', 'ready');
            } else {
                this.updateStatus('Backend error', 'error');
            }
        } catch (error) {
            this.updateStatus('No backend connection', 'error');
            console.error('Backend connection failed:', error);
        }
    }
    
    addMarkdownCell() {
        const cellId = 'cell_' + Date.now();
        const cell = {
            id: cellId,
            type: 'markdown',
            code: '# Markdown Cell\n\nWrite your markdown here...',
            output: '',
            error: '',
            execution_count: null,
            timestamp: new Date().toISOString()
        };

        this.cells.push(cell);
        this.renderMarkdownCell(cell);
        this.updateCellCount();
    }
    
    renderMarkdownCell(cell) {
        const container = document.getElementById('cellsContainer');
        const cellElement = document.createElement('div');
        cellElement.className = 'cell markdown-cell';
        cellElement.id = cell.id;

        cellElement.innerHTML = `
            <div class="cell-header">
                <span class="cell-number">Markdown</span>
                <div class="cell-actions">
                    <button class="cell-btn" onclick="lunabook.deleteCell('${cell.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="cell-input">
                <textarea class="code-editor markdown-editor" placeholder="Enter Markdown...">${cell.code}</textarea>
            </div>
        `;

        container.appendChild(cellElement);
    }
    
    async runAllCells() {
        if (!this.currentNotebook) return;
        
        this.updateStatus('Running all cells...', 'running');
        
        for (let cell of this.cells) {
            if (cell.type !== 'markdown' && cell.code.trim()) {
                await this.runCell(cell.id);
                // Small delay between cells
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        this.updateStatus('All cells executed', 'ready');
    }
    
    clearAllOutputs() {
        if (confirm('Clear all cell outputs?')) {
            this.cells.forEach(cell => {
                cell.output = '';
                cell.error = '';
                cell.execution_count = null;
            });
            this.renderCells();
            this.updateStatus('All outputs cleared', 'ready');
        }
    }
}

// Initialize LunaBook
const lunabook = new LunaBook();

// Global functions for onclick handlers
window.createNewNotebook = () => lunabook.createNewNotebook();
window.showTemplates = () => lunabook.showTemplates();