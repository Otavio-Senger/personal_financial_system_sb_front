let editingId = null;
const API_URL = "http://localhost:8080";

// ---------------- HELPERS ---------------
function showMessage(text, isError = false) {
    const message = document.getElementById("message");
    message.textContent = text;
    message.className = isError ? "message error" : "message success"; //TRUE CONDITION : FALSE CONDITION
}

// READS THE ERROR JSON SENT BY THE API: {"error": "..."} or {"filed": "message"}
async function getErrorText(response) { //RESPONSE: HTTP RESPONSE
    try {
        const data = await response.json();
        return data.error ? data.error : Object.values(data).join(" | "); //Object.values() = RETURN AN ARRAY CONTAINING THE VALUES OF AN OBJECT'S PROPERTIES
        //join(" | ") = CONVERTS THE ELEMENTS OF AN ARRAY INTO A SINGLE STRING, USING THE SPECIFIED SEPARATOR (" | ")
    } catch (e) {
        return `Request failed (status ${response.status})`; //HTTP STATUS
    }
}

function formatMoney(value) {
    return Number(value).toLocaleString("pt-BR", {style: "currency", currency: "BRL"})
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
    if (!response.ok) {
        showMessage(await getErrorText(response), true);
        return;
    }
    const categories = await response.json();

    const list = document.getElementById("categories");
    list.replaceChildren(); //REMOVE ALL OF ITS CHILD ELEMENTS

    const select = document.getElementById("category");
    const previousValue = select.value; //REMEMBER THE CURRENT CHOICE
    select.replaceChildren();
    const placeholder = document.createElement("option")
    placeholder.value = "";
    placeholder.textContent = "Select Category";
    select.appendChild(placeholder);

    categories.forEach(category => { //CATEGORY: EACH ELEMENT  //=> : FOR EACH ELEMENT, EXECUTE THE CODE USING THE VARIABLE CATEGORY
        const item = document.createElement("li");
        item.textContent = `${category.name} (${category.type})`; // NAME, TYPE = SAME JSON
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteCategory(category));
        item.appendChild(deleteButton);
        list.appendChild(item);

        const option = document.createElement("option");
        option.value = category.id; //INTERNAL VALUE
        option.textContent = `${category.name} (${category.type})`; // VISIBLE TEXT
        select.appendChild(option);
    });

    select.value = previousValue; //RESTORE THE CHOICE
    if (select.selectedIndex === -1) {
        select.selectedIndex = 0; //THE OLD CATEGORY NO LONGER EXISTS
    }
}

// ------- CATEGORY MANAGEMENT -----------

const categoryForm = document.getElementById("category-form");

async function createCategory(event) {
    event.preventDefault();

    const category = {
        name: document.getElementById("category-name").value.trim(),
        type: document.getElementById("category-type").value
    };

    try {
        const response = await fetch(`${API_URL}/categories`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(category)
        });
        if (!response.ok) {
            showMessage(await getErrorText(response), true);
            return;
        }
        showMessage("Category created.");
        categoryForm.reset();
        loadCategories();
    } catch (error) {
        showMessage(`Could not reach the API. Is it running on ${API_URL}?`, true);
    }
}

async function deleteCategory(category) {
    if (!confirm(`Delete the category "${category.name}"?`)) {
        return;
    }
    try {
        const response = await fetch(`${API_URL}/categories/${category.id}`, {method: "DELETE"});
        if (response.status === 409) {
            showMessage(`"${category.name}" has transactions, so it cannot be deleted. Delete or change those transactions first`, true);
            return;
        }
        if (!response.ok) {
            showMessage(await getErrorText(response), true);
            return;
        }
        showMessage("Category deleted.");
        loadCategories();
    } catch (error) {
        showMessage(`Could not reach the API. Is it running on ${API_URL}?`, true);
    }
}

categoryForm.addEventListener("submit", createCategory);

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
        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => startEdit(transaction))
        actions.appendChild(editButton);
        actions.appendChild(deleteButton); //INSERT THE BUTTON INSIDE THE CELL <td>
        row.appendChild(actions); //INSERT ACTIONS INSIDE THE ROW

        tbody.appendChild(row); //ADD THE ROW TO THE TABLE
    })
}

async function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this transaction?")) { //QUESTION BOX
        return; // INTERRUPT EXECUTION
    }
    const response = await fetch(`${API_URL}/transactions/${id}`, {method: "DELETE"}); //DELETE / WHERE
    if (!response.ok) { //!200/299
        showMessage(await getErrorText(response), true);
        return;
    }
    if (editingId === id) {
        stopEdit();
    }
    showMessage("Transaction deleted"); //isErros = false
    loadTransactions(); // LOAD TRANSACTIONS AGAIN
}

// ------------- START ----------
async function init() {
    try {
        await Promise.all([loadCategories(), loadTransactions()]);
    } catch (error) {
        showMessage(`Could not reach the API. Is it running on ${API_URL}?`, true)
    }
}

init();

// ------------ CREATE / EDIT TRANSACTION ----------
const form = document.getElementById("transaction-form");

function startEdit(transaction) {
    editingId = transaction.id; //SAVE THE TRANSACTION ID
    document.getElementById("description").value = transaction.description;
    document.getElementById("amount").value = transaction.amount;
    document.getElementById("date").value = transaction.date;
    document.getElementById("category").value = transaction.category.id;

    document.getElementById("form-title").textContent = `Edit Transaction #${transaction.id}`;
    document.getElementById("submit-button").textContent = "Update";
    document.getElementById("cancel-button").hidden = false;
    form.scrollIntoView({behavior: "smooth"}); // AUTOMATICALLY SCROLL TO THE FORM
}

function stopEdit() {
    editingId = null;
    form.reset();
    document.getElementById("form-title").textContent = "New Transaction";
    document.getElementById("submit-button").textContent = "Save";
    document.getElementById("cancel-button").hidden = true;

}

async function saveTransaction(event) {
    event.preventDefault(); //STOP THE BROWSER FROM RELOADING THE PAGE

    const transaction = { //OBJECT
        //PROPERTIES
        description: document.getElementById("description").value.trim(),// .trim() = REMOVE THE BLANK SPACES
        amount: document.getElementById("amount").value, // .value() = GET THE VALUE WRITTEN BY THE USER
        date: document.getElementById("date").value,
        category: {id: Number(document.getElementById("category").value)} // {} = OBJECT id: = PROPERTY
    };

    const isEditing = editingId !== null;
    const url = isEditing ? `${API_URL}/transactions/${editingId}` : `${API_URL}/transactions`;
    const method = isEditing ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {"Content-Type": "application/json"}, // I'M SENDING THE DATA IN JSON FORMAT
            body: JSON.stringify(transaction), // CONVERT TO JSON
        });
        if (!response.ok) {
            showMessage(await getErrorText(response), true);
            return;
        }
        showMessage(isEditing ? "Transaction updated." : "Transaction created.");
        stopEdit();
        loadTransactions();
    } catch (error) {
        showMessage(`Could not reach the API. Is it running on ${API_URL}?`, true);
    }
}

form.addEventListener("submit", saveTransaction);
document.getElementById("cancel-button").addEventListener("click", stopEdit);

