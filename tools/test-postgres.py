import os,subprocess
from pathlib import Path
env=os.environ.copy();env.update(DB_CONNECTION='pgsql',DB_HOST='127.0.0.1',DB_PORT='5433',DB_DATABASE='lifeos_test',DB_USERNAME='lifeos',DB_PASSWORD=Path('.local/pg-password.txt').read_text())
r=subprocess.run(['php','artisan','test'],env=env);raise SystemExit(r.returncode)
