import requests
import json

# Test backend connection
try:
    response = requests.get('http://localhost:8000/api/notebooks')
    print(f"GET /api/notebooks: {response.status_code}")
    print(f"Response: {response.json()}")
    
    # Test creating notebook
    response = requests.post('http://localhost:8000/api/notebooks', 
                           json={'name': 'Test Notebook'})
    print(f"POST /api/notebooks: {response.status_code}")
    print(f"Response: {response.json()}")
    
except Exception as e:
    print(f"Error: {e}")
    print("Make sure the server is running with: python main.py")