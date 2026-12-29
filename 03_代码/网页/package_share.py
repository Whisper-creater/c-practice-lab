"""用项目的 Miniconda 在完成网页构建后生成 Windows x64 便携版。"""
from hashlib import sha256
from importlib.metadata import distribution
from io import BytesIO
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUTPUT = ROOT / "C-Practice-Lab-Windows-x64.zip"
PREFIX = "C练习室/"
EMBED = "python-3.13.16-embed-amd64.zip"
# https://www.python.org/downloads/release/python-31316/
DIGEST = "97dae5274cc54867065e8d5a3226e48c35017ed332a0fdb0e27d5b5821961297"
START = r"""@echo off
setlocal
cd /d "%~dp0"
set "DEEPSEEK_API_KEY="
set "DEEPSEEK_MODEL="
"runtime\python.exe" -B -X utf8 "runtime\app\server.py" --share --port 5191 --open
if not errorlevel 1 exit /b 0
echo Cannot start C Lab. Please extract the entire ZIP first.
pause
"""


def embedded_python():
    cache = HERE / "分享包缓存" / EMBED
    if cache.exists():
        data = cache.read_bytes()
    else:
        with urlopen("https://www.python.org/ftp/python/3.13.16/" + EMBED, timeout=120) as r:
            data = r.read()
    if sha256(data).hexdigest() != DIGEST:
        raise ValueError(f"Python 嵌入版校验失败，请核实下载文件 {cache}")
    if not cache.exists():
        cache.parent.mkdir(exist_ok=True)
        cache.write_bytes(data)
    return ZipFile(BytesIO(data))


def add_runtime(out):
    folder = PREFIX + "runtime/"
    with embedded_python() as python:
        for name in python.namelist():
            out.writestr(folder + name, python.read(name))
    # 仅选择 requests 及其依赖的纯 Python 模块、证书和许可文件。
    for package in ("requests", "urllib3", "certifi", "idna", "charset-normalizer"):
        dist = distribution(package)
        module = package.replace("-", "_")
        for entry in dist.files:
            name = entry.as_posix()
            if ((name.startswith(module + "/") and name.endswith(".py")) or
                    name == "certifi/cacert.pem" or name.startswith(f"{module}-{dist.version}.dist-info/licenses/")):
                out.write(dist.locate_file(entry), folder + name)
    source = HERE.parent / "DeepTutor"
    for name in ("services/practice/answers.py", "services/practice/scheduler.py", "learning/grading.py"):
        out.write(source / "deeptutor" / name, folder + "deeptutor/" + name)
    out.write(source / "LICENSE", folder + "deeptutor/LICENSE")


def browser_licenses():
    packages = json.loads((HERE / "package-lock.json").read_text("utf-8"))["packages"]
    texts = []
    for path, pkg in packages.items():
        if path and not pkg.get("dev"):
            for license_file in sorted((HERE / path).glob("licen?e*", case_sensitive=False)):
                texts.append(f"{path.removeprefix('node_modules/')} {pkg['version']}\n"
                             + license_file.read_text("utf-8"))
    return "\n\n".join(texts)


def main():
    # 明确列出每个成品，不扫描项目目录、资料或任何个人配置。
    page = (ROOT / "C语言刷题.html").read_bytes()
    temp = OUTPUT.with_suffix(".zip.part")
    with ZipFile(temp, "w", compression=ZIP_DEFLATED) as out:
        out.writestr(PREFIX + "启动刷题.cmd", START.replace("\n", "\r\n"))
        out.write(HERE / "使用说明.txt", PREFIX + "使用说明.txt")
        out.writestr(PREFIX + "C语言刷题.html", page)
        out.write(HERE / "server.py", PREFIX + "runtime/app/server.py")
        out.write(HERE / "运行环境/clang.js", PREFIX + "03_代码/网页/运行环境/clang.js")
        out.writestr(PREFIX + "03_代码/网页/第三方许可.txt", browser_licenses())
        out.write(ROOT / "LICENSE", PREFIX + "LICENSE")
        out.write(ROOT / "NOTICE", PREFIX + "NOTICE")
        out.write(HERE / "node_modules/@live-codes/clang-wasm/THIRD-PARTY-NOTICES.md",
                  PREFIX + "03_代码/网页/clang-THIRD-PARTY-NOTICES.md")
        add_runtime(out)
    temp.replace(OUTPUT)
    print(f"{OUTPUT}  {OUTPUT.stat().st_size / 1024**2:.1f} MiB")


if __name__ == "__main__":
    main()
