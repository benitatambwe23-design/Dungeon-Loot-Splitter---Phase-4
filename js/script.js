// ===== GLOBAL ARRAY (REQUIRED) =====
const STORAGE_KEY = "lootSplitterState";
const STUDENT_ID = "benitaT"; 

const lootArray = [];

// ===== EVENT LISTENERS (REQUIRED) =====
document.getElementById("addLootBtn").addEventListener("click", addLoot);
document.getElementById("splitLootBtn").addEventListener("click", splitLoot);
document.getElementById("partySize").addEventListener("input", function() {
    saveState();
    splitLoot();
});
document.getElementById("resetBtn").addEventListener("click", resetAll);
document.getElementById("syncBtn").addEventListener("click", syncToServer);
document.getElementById("loadBtn").addEventListener("click", loadFromServer);

function saveState() {

    const partySize = parseInt(document.getElementById("partySize").value);

    const state = {
        loot: lootArray,
        partySize: partySize
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function restoreState() {

    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return;

    try {

        const parsed = JSON.parse(saved);

        if (parsed.loot && Array.isArray(parsed.loot)) {

            parsed.loot.forEach(item => {

                if (
                    item.name &&
                    typeof item.value === "number" &&
                    item.value >= 0 &&
                    item.quantity >= 1
                ) {
                    lootArray.push(item);
                }

            });

        }

        if (parsed.partySize && parsed.partySize >= 1) {
            document.getElementById("partySize").value = parsed.partySize;
        }

    } catch (e) {

        console.log("Restore failed");

    }

}
// ===== ADD LOOT FUNCTION =====
function addLoot() {

    const nameInput = document.getElementById("lootName");
    const valueInput = document.getElementById("lootValue");
    const quantityInput = document.getElementById("lootQuantity");

    const error = document.getElementById("lootError");

    const name = nameInput.value.trim();
    const value = parseFloat(valueInput.value);
    const quantity = parseInt(quantityInput.value);


    error.textContent = "";

    // VALIDATION
    if (name === "") {
        error.textContent = "Loot name required";
        return;
    }

    if (isNaN(value) || value < 0) {
        error.textContent = "Invalid loot value";
        return;
    }

    // STORE OBJECT IN ARRAY
    const lootObject = {
    name: name,
    value: value,
    quantity: quantity
};

 lootArray.push(lootObject);

saveState();
updateUI();

   
    // CLEAR INPUTS
    nameInput.value = "";
    valueInput.value = "";
    quantityInput.value = 1;
}
function updateUI() {
    renderLoot();
    splitLoot();
}
// ===== RENDER FUNCTION =====
function renderLoot() {

    const lootRows = document.getElementById("lootRows");
    const totalDisplay = document.getElementById("totalLoot");
    const noLootMessage = document.getElementById("noLootMessage");

    lootRows.innerHTML = "";

    let total = 0;

    if (lootArray.length === 0) {
        noLootMessage.style.display = "block";
    } else {
        noLootMessage.style.display = "none";
    }

    for (let i = 0; i < lootArray.length; i++) {

        const item = lootArray[i];

        const row = document.createElement("div");
        row.className = "loot-row";

        const nameCell = document.createElement("div");
        nameCell.className = "loot-cell";
        nameCell.innerText = item.name;

        const valueCell = document.createElement("div");
        valueCell.className = "loot-cell";
        valueCell.innerText = item.value.toFixed(2);

        const quantityCell = document.createElement("div");
        quantityCell.className = "loot-cell";
        quantityCell.innerText = item.quantity;

        const actionCell = document.createElement("div");
        actionCell.className = "loot-cell";

        const removeBtn = document.createElement("button");
        removeBtn.innerText = "Remove";

        removeBtn.addEventListener("click", function () {
            removeLoot(i);
        });

        actionCell.appendChild(removeBtn);

        row.appendChild(nameCell);
        row.appendChild(valueCell);
        row.appendChild(quantityCell);
        row.appendChild(actionCell);

        lootRows.appendChild(row);

        total += item.value * item.quantity;
    }

    totalDisplay.textContent = total.toFixed(2);
}



// ===== SPLIT FUNCTION =====
function splitLoot() {

    const partySize = parseInt(document.getElementById("partySize").value);
    const error = document.getElementById("splitError");
    const results = document.getElementById("results");

    error.textContent = "";

    // EDGE CASES
    if (lootArray.length === 0) {
        results.classList.add("hidden");

    document.getElementById("finalTotal").textContent = "0.00";
    document.getElementById("perMember").textContent = "0.00";

    error.textContent = "No loot entered";
    return;
}

    if (isNaN(partySize) || partySize < 1) {
        error.textContent = "Invalid party size";
        return;
    }

    let total = 0;

    // LOOP REQUIRED
    for (let i = 0; i < lootArray.length; i++) {
        total += lootArray[i].value * lootArray[i].quantity;
    }

    const perMember = total / partySize;

    document.getElementById("finalTotal").textContent = total.toFixed(2);
    document.getElementById("perMember").textContent = perMember.toFixed(2);
    results.classList.remove("hidden");
}
function removeLoot(index) {
lootArray.splice(index, 1);

saveState();
updateUI();

}

function resetAll() {

    lootArray.length = 0;

    document.getElementById("partySize").value = 1;

    localStorage.removeItem(STORAGE_KEY);

    document.getElementById("finalTotal").textContent = "0.00";
    document.getElementById("perMember").textContent = "0.00";

    updateUI();
}

function syncToServer() {

    const payload = {
        studentId: STUDENT_ID,
        state: {
            loot: lootArray,
            partySize: parseInt(document.getElementById("partySize").value)
        }
    };

    fetch(`http://goldtop.hopto.org/save/${STUDENT_ID}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {

        if (data.status === "saved") {
            document.getElementById("serverMessage").textContent = "Saved to server";
        } else {
            document.getElementById("serverMessage").textContent = "Error saving";
        }

    })
    .catch(() => {
        document.getElementById("serverMessage").textContent = "Network error";
    });

}
function loadFromServer() {

    fetch(`http://goldtop.hopto.org/load/${STUDENT_ID}`)
    .then(res => res.json())
    .then(data => {

        if (data.status === "loaded" && data.state) {

            const tempLoot = [];
            const tempPartySize = data.state.partySize;

            // validation loot
            if (Array.isArray(data.state.loot)) {

                data.state.loot.forEach(item => {

                    if (
                        item.name &&
                        typeof item.value === "number" &&
                        item.value >= 0 &&
                        item.quantity >= 1
                    ) {
                        tempLoot.push(item);
                    }

                });

            }

            // validation partySize
            if (typeof tempPartySize === "number" && tempPartySize >= 1) {

                // assign AFTER validation
                lootArray.length = 0;
                tempLoot.forEach(i => lootArray.push(i));

                document.getElementById("partySize").value = tempPartySize;

                saveState();
                updateUI();

                document.getElementById("serverMessage").textContent = "Loaded from server";

            }

        } else if (data.status === "empty") {

            document.getElementById("serverMessage").textContent = "No data found";

        }

    })
    .catch(() => {
        document.getElementById("serverMessage").textContent = "Load failed";
    });

}
document.addEventListener("DOMContentLoaded", function() {

    restoreState();

    updateUI();

});


