import threading, webbrowser, uvicorn, os
from pathlib import Path

if __name__ == "__main__":
    os.chdir(Path(__file__).parent)
    from server import app

    threading.Timer(1.5, lambda: webbrowser.open("http://127.0.0.1:8000")).start()
    uvicorn.run(app, host="127.0.0.1", port=8000)
