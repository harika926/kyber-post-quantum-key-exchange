function addStep(text) {
    const div = document.createElement("div");
    div.innerText = "➡ " + text;
    document.getElementById("steps").appendChild(div);

    // auto scroll
    const steps = document.getElementById("steps");
    steps.scrollTop = steps.scrollHeight;
}

function getAlgo() {
    return document.getElementById("algo").value;
}

function getMode() {
    return document.getElementById("mode").value;
}

// ================= STEP 1 =================
async function step1() {
    if (getAlgo() === "kyber") {
        const res = await fetch("/api/step1");
        const data = await res.json();

        document.getElementById("bobKey").innerText = data.bob_public;
        addStep("🔑 Bob generated Kyber keys");
    } else {
        addStep("🔑 DH: Alice & Bob generate private keys");
    }
}

// ================= STEP 2 =================
async function step2() {
    if (getAlgo() === "kyber") {
        const res = await fetch("/api/step2");
        const data = await res.json();

        addStep("📡 Bob shared public key");
    } else {
        addStep("📡 DH: Public values exchanged (g^a mod p, g^b mod p)");
    }
}

// ================= STEP 3 =================
async function step3() {
    const message = document.getElementById("message").value;

    if (!message.trim()) {
        alert("Enter a message first!");
        return;
    }

    if (getAlgo() === "kyber") {
        const res = await fetch("/api/step3", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ message })
        });

        const data = await res.json();

        document.getElementById("ciphertext").innerText = data.ciphertext;
        document.getElementById("sharedKey").innerText = data.shared_secret;

        addStep("🔐 Kyber: Message encrypted");
    } else {
        const res = await fetch("/api/dh/normal", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ message })
        });

        const data = await res.json();
        // 🔥 SHOW DH KEY DETAILS
document.getElementById("pVal").innerText = data.p;
document.getElementById("gVal").innerText = data.g;
document.getElementById("alicePub").innerText = data.alice_public;
document.getElementById("bobPub").innerText = data.bob_public;
document.getElementById("dhKey").innerText = data.shared_key;

        document.getElementById("sharedKey").innerText = data.shared_key;
        document.getElementById("ciphertext").innerText = "XOR Encrypted";

        addStep("🔐 DH: Message encrypted");
    }
}

// ================= STEP 4 =================
async function step4() {
    const algo = getAlgo();
    const mode = getMode();

    // ===== KYBER =====
    if (algo === "kyber") {
        const res = await fetch(`/api/step4?mode=${mode}`);
        const data = await res.json();

        document.getElementById("encrypted").innerText = data.ciphertext;
        document.getElementById("intercepted").innerText =
            "❌ Mallory cannot decrypt (Kyber secure)";

        addStep("⚡ Kyber: Secure transmission (MITM failed)");
    }

    // ===== DIFFIE-HELLMAN =====
    else {
        if (mode === "mitm") {
            const res = await fetch("/api/dh/mitm/start", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    message: document.getElementById("message").value
                })
            });

            const data = await res.json();

            window.session_id = data.session_id;

            document.getElementById("intercepted").innerText =
                "👀 Mallory intercepted: " + data.intercepted;

            addStep("⚠️ DH: Mallory intercepted the message");
        } else {
            document.getElementById("intercepted").innerText =
                "❌ Not intercepted";

            addStep("⚡ DH: Message transmitted safely");
        }
    }
}

// ================= STEP 5 =================
async function step5() {
    const algo = getAlgo();
    const mode = getMode();

    const originalMsg = document.getElementById("message").value;
    const attackerMsg = document.getElementById("attackerMessage").value;

    if (!originalMsg.trim()) {
        alert("Enter message first!");
        return;
    }

    // ================= KYBER =================
    if (algo === "kyber") {
        const res = await fetch("/api/step5");
        const data = await res.json();

        document.getElementById("bob-message").innerText = data.final;

        if (attackerMsg.trim()) {
            addStep("🕵️ Mallory tried to modify message ❌ (blocked by Kyber)");
        }

        addStep("📬 Kyber: Bob received secure message");
    }

    // ================= DIFFIE-HELLMAN =================
    else {
        if (mode === "mitm") {

            // 🔴 ONLY MODIFY IF ATTACKER GIVES INPUT
            if (attackerMsg.trim()) {

                const res = await fetch("/api/dh/mitm/forward", {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({
                        session_id: window.session_id,
                        modified: attackerMsg
                    })
                });

                const data = await res.json();

                document.getElementById("bob-message").innerText = data.bob;

                addStep("💀 Mallory modified message successfully (DH vulnerable)");
            }
            else {
                document.getElementById("bob-message").innerText = originalMsg;
                addStep("⚠️ Mallory intercepted but did not modify");
            }
        } 
        else {
            document.getElementById("bob-message").innerText = originalMsg;
            addStep("📬 DH: Message delivered safely");
        }
    }
}