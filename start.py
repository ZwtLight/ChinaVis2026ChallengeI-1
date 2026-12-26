"""Start the ChinaVis development servers. Ctrl+C stops both."""
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent
FRONTEND = ROOT / "frontend"
VITE = FRONTEND / "node_modules" / "vite" / "bin" / "vite.js"
VENV = ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def stop_all(children):
    # Only signal processes we started. Never kill a process by port number.
    for child in children.values():
        if child.poll() is None:
            child.terminate()
    for child in children.values():
        try:
            child.wait(timeout=4)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait()


def main():
    node = shutil.which("node")
    if not node or not VITE.is_file():
        print("请安装 Node.js 并在仓库根目录执行 npm ci --prefix frontend。", file=sys.stderr)
        return 1
    python = str(VENV) if VENV.is_file() else sys.executable
    if subprocess.run([python, "-c", "import flask, flask_cors"]).returncode:
        print(f'请执行 "{python}" -m pip install -r backend/requirements.txt', file=sys.stderr)
        return 1

    stopping = False

    def request_stop(signum, frame):
        nonlocal stopping
        stopping = True

    signal.signal(signal.SIGINT, request_stop)
    signal.signal(signal.SIGTERM, request_stop)
    if os.name == "nt":
        signal.signal(signal.SIGBREAK, request_stop)
    # Avoid npm shell wrappers and the Flask reloader so each server is a direct child.
    servers = [
        ("Flask", ROOT, [python, "-m", "flask", "--app", "backend.app:app", "run",
                         "--host", "127.0.0.1", "--port", "5000", "--no-reload", "--no-debugger"]),
        ("Vite", FRONTEND, [node, "--dns-result-order=ipv4first", str(VITE),
                            "--host", "127.0.0.1", "--port", "3000", "--strictPort"]),
    ]
    children = {}
    try:
        print("正在启动 ChinaVis，按 Ctrl+C 同时停止前后端。", flush=True)
        for name, cwd, command in servers:
            if stopping:
                break
            children[name] = subprocess.Popen(
                command, cwd=cwd, stdin=subprocess.DEVNULL,
                start_new_session=os.name != "nt",
                creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if os.name == "nt" else 0,
            )
        while not stopping:
            for name, child in children.items():
                code = child.poll()
                if code is not None:
                    print(f"{name} 已退出（退出码 {code}），正在停止另一项服务。", flush=True)
                    return code if code > 0 else 1
            time.sleep(0.2)
        return 0
    except OSError as exc:
        print(f"启动失败：{exc}", file=sys.stderr)
        return 1
    finally:
        stop_all(children)
        print("本次启动的服务已停止。", flush=True)


if __name__ == "__main__":
    sys.exit(main())
