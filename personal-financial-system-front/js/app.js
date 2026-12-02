const API_URL = "http://localhost:8080";

// ---------------- HELPERS ---------------
function showMessage(text, isError = false) {
    const message = document.createElement("message");
    message.textContent = text;
    message.className = isError ? "message error" : "message success"; //TRUE CONDITION : FALSE CONDITION
}
// READS THE ERROR JSON SENT BY THE API: {"error": "..."} or {"filed": "message"}
async function getErrorText(response){ //RESPONSE: HTTP RESPONSE
    try{
        const data = await response.json();
        return data.error ? data.error : Object.values(data).join(" | "); //Object.values() = RETURN AN ARRAY CONTAINING THE VALUES OF AN OBJECT'S PROPERTIES
        //join(" | ") = CONVERTS THE ELEMENTS OF AN ARRAY INTO A SINGLE STRING, USING THE SPECIFIED SEPARATOR (" | ")
    }catch (e){
        return `Request failed (status ${response.status})`; //HTTP STATUS
    }
}

function formatMoney(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
} //CONVERTS INTO A BR CURRENCY VALUE

function formatDate(isoDate) {
    const [year, month, day] = isoDate.split("-");
    return `${day}/${month}/${year}`;
} //2026-11-24 -> 24/11/2026

function addCell(row, text) {
    const cell = document.createElement("td"); //td = CELL
    cell.textContent = text;
    row.appendChild(cell); //ADD AN HTML ELEMENT AS A CHILD OF ANOTHER ELEMENT
} //ADD CELL TO TABLE


// ---------- CATEGORIES -----------

async function loadCategories() {
    const response = await fetch(`${API_URL}/categories`); //${} = INSERT A VARIABLE VALUE INTO A TEXT
    const categories = await response.json();

    const list = document.getElementById("categories");
    list.innerHTML = "";

    categories.forEach(category => { //CATEGORY: EACH ELEMENT  //=> : FOR EACH ELEMENT, EXECUTE THE CODE USING THE VARIABLE CATEGORY
        const item = document.createElement("li");
        item.textContent = `${category.name} (${category.type})`; // NAME, TYPE = SAME JSON
        list.appendChild(item);
    });
}

// -------- TRANSACTIONS ---------
async function loadTransactions() {
    const response = await fetch(`${API_URL}/transactions`); // THE STANDARD METHOD IS 'GET'
    if (!response.ok) { //! 200/299
        showMessage(await getErrorText(response), true); //METHOD showMessage
        return; // INTERRUPTS EXECUTION
    }
    const transactions = await response.json();

    const tbody = document.getElementById("transactions-body");
    tbody.replaceChildren(); //CLEAN THE TABLE

    transactions.forEach(transaction => {
        const row = document.createElement("tr");

        addCell(row, formatDate(transaction.date)); // DATE = SAME JSON
        addCell(row, transaction.description);
        addCell(row, `${transaction.category.name} (${transaction.category.type})`); //SAME JSON
        addCell(row, formatMoney(transaction.amount));

        const actions = document.createElement("td"); //td = Table Data
        const deleteButton = document.createElement("button"); //THE BUTTON IS IN THE TABLE
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteTransaction(transaction.id));
        actions.appendChild(deleteButton); //INSERT THE BUTTON INSIDE THE CELL <td>
        row.appendChild(actions); //INSERT ACTIONS INSIDE THE ROW

        tbody.appendChild(row); //ADD THE ROW TO THE TABLE
    })
}

async function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }
    const response = await fetch(`${API_URL}/transactions/${id}`, { method: "DELETE" });
    if (!response.ok) {
        showMessage(await getErrorText(response), true);
        return;
    }
    showMessage("Transaction deleted");
    loadTransactions();
}