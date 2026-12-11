import sys
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SRC_PATH = os.path.abspath(os.path.join(BASE_DIR, "..", "src"))
sys.path.insert(0, SRC_PATH)

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from kyber_py.kyber import Kyber512
from kyber_py.diffie_hellman import generate_dh
from kyber_py.encryption import encrypt, decrypt
from hashlib import sha256
import random

app = Flask(__name__, static_folder="ui", static_url_path="")
CORS(app)

messages = []
session_data = {}
dh_sessions = {}

# ================= KYBER =================

@app.route("/api/step1")
def step1():
    pk, sk = Kyber512.keygen()
    session_data["pk"] = pk
    session_data["sk"] = sk

    return jsonify({
        "step": "Bob generated keys",
        "bob_public": pk.hex()[:60] + "..."
    })

@app.route("/api/step2")
def step2():
    return jsonify({
        "step": "Bob shared public key"
    })

@app.route("/api/step3", methods=["POST"])
def step3():
    message = request.json.get("message", "")

    shared, ct = Kyber512.encaps(session_data["pk"])
    session_data["ct"] = ct
    session_data["shared"] = shared
    session_data["message"] = message

    key = sha256(shared).digest()

    encrypted = bytes([
        message.encode()[i] ^ key[i % len(key)]
        for i in range(len(message))
    ])

    session_data["encrypted"] = encrypted

    return jsonify({
        "step": "Alice encrypted message",
        "ciphertext": ct.hex()[:60] + "...",
        "shared_secret": shared.hex()[:60] + "..."
    })

@app.route("/api/step4")
def step4():
    mode = request.args.get("mode", "secure")

    if mode == "mitm":
        return jsonify({
            "step": "Mallory tried but FAILED ❌",
            "ciphertext": session_data["ct"].hex()[:60] + "...",
            "intercepted": "❌ Cannot decrypt"
        })
    else:
        return jsonify({
            "step": "Ciphertext transmitted over network",
            "ciphertext": session_data["ct"].hex()[:60] + "...",
            "intercepted": "❌ Not intercepted"

        })

@app.route("/api/step5")
def step5():
    key = sha256(session_data["shared"]).digest()

    decrypted = bytes([
        session_data["encrypted"][i] ^ key[i % len(key)]
        for i in range(len(session_data["encrypted"]))
    ]).decode()

    return jsonify({
        "step": "Bob decrypted message",
        "final": decrypted
    })

# ================= DIFFIE-HELLMAN =================

@app.route('/api/dh/normal', methods=['POST'])
def dh_normal():
    message = request.json.get("message", "")
    dh = generate_dh()

    cipher = encrypt(message, dh["key_a"])
    final = decrypt(cipher, dh["key_b"])

    return jsonify({
    "p": dh["p"],
    "g": dh["g"],
    "alice_public": dh["A"],
    "bob_public": dh["B"],
    "shared_key": dh["key_a"],
    "message": final
})
    

@app.route('/api/dh/mitm/start', methods=['POST'])
def dh_mitm_start():
    message = request.json.get("message", "")

    key_am = random.randint(1,50)
    key_mb = random.randint(1,50)

    cipher = encrypt(message, key_am)
    intercepted = decrypt(cipher, key_am)

    session_id = str(random.randint(1000,9999))
    dh_sessions[session_id] = {"key_mb": key_mb}

    return jsonify({
        "session_id": session_id,
        "intercepted": intercepted
    })

@app.route('/api/dh/mitm/forward', methods=['POST'])
def dh_mitm_forward():
    data = request.json

    session = dh_sessions.get(data["session_id"])
    key_mb = session["key_mb"]

    cipher = encrypt(data["modified"], key_mb)
    final = decrypt(cipher, key_mb)

    return jsonify({
        "bob": final
    })

# ================= UI =================

@app.route("/")
def index():
    return send_from_directory("ui", "index.html")

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("ui", path)

# ================= RUN =================

if __name__ == "__main__":
    print("🔥 Server running at http://localhost:5000")
    app.run(debug=True)