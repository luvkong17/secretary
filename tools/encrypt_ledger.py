"""ledger.json(평문)을 비밀번호로 암호화해서 공개 저장소에 올릴 수 있는 형태로 바꿔요.
사용: python3 tools/encrypt_ledger.py 평문.json 비밀번호 > ledger.json
브라우저(index.html)는 같은 방식(PBKDF2-SHA256 + AES-GCM)으로 풀어요."""
import base64, json, os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

src, pw = sys.argv[1], sys.argv[2]
plain = open(src, 'rb').read(); json.loads(plain)
salt, iv, it = os.urandom(16), os.urandom(12), 200000
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=it).derive(pw.encode())
data = AESGCM(key).encrypt(iv, plain, None)
b = lambda x: base64.b64encode(x).decode()
print(json.dumps({"encrypted": True, "iterations": it, "salt": b(salt), "iv": b(iv), "data": b(data)}))
