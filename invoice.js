const clientNameInput = document.getElementById('client-name');
const invoiceDateInput = document.getElementById('invoice-date');
const sellerInput = document.getElementById('seller');
const invoiceTableBody = document.getElementById('invoice-table-body');
const addRowButton = document.getElementById('add-row');
const clearAllButton = document.getElementById('clear-all');
const saveInvoiceButton = document.getElementById('save-invoice');
const downloadPdfButton = document.getElementById('download-pdf');
const downloadJpgButton = document.getElementById('download-jpg');
const statusMessage = document.getElementById('status-message');
const savedInvoicesList = document.getElementById('saved-invoices-list');

const previewClientName = document.getElementById('preview-client-name');
const previewDate = document.getElementById('preview-date');
const previewSeller = document.getElementById('preview-seller');

const CURRENT_INVOICE_KEY = 'currentInvoiceData';
const SAVED_INVOICES_KEY = 'savedInvoices';
const MAX_ROWS_PAGE_1 = 12;
const MAX_ROWS_REST = 20;

const today = new Date();

function formatDate(date) {
    if (!date || isNaN(new Date(date).getTime())) return '[Fecha]';
    const d = new Date(date);
    const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
    return d.toLocaleDateString('es-ES', options);
}

function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = 'status-message ' + type;

    setTimeout(() => {
        statusMessage.textContent = 'Datos cargados.';
        statusMessage.className = 'status-message info';
    }, 3000);
}

// --- Gestión de Datos de la Factura Actual ---

function getCurrentInvoiceData() {
    const invoiceData = {
        clientName: clientNameInput.value,
        date: invoiceDateInput.value,
        seller: sellerInput.value,
        items: []
    };

    const rows = invoiceTableBody.querySelectorAll('tr');
    rows.forEach(row => {
        const inputs = row.querySelectorAll('input');
        const item = {
            code: inputs[0].value,
            quantity: inputs[1].value,
            detail: inputs[2].value,
            observations: inputs[3].value
        };
        if (Object.values(item).some(val => (val || '').trim() !== '')) {
            invoiceData.items.push(item);
        }
    });

    return invoiceData;
}

function saveCurrentToLocalStorage() {
    const invoiceData = getCurrentInvoiceData();
    localStorage.setItem(CURRENT_INVOICE_KEY, JSON.stringify(invoiceData));
    showStatus('Datos guardados automáticamente', 'info');
}

function loadInvoiceData(invoiceData) {
    clientNameInput.value = invoiceData.clientName || '';
    invoiceDateInput.value = invoiceData.date || today.toISOString().split('T')[0];
    sellerInput.value = invoiceData.seller || '';

    previewClientName.textContent = invoiceData.clientName || '[Nombre del cliente]';
    previewSeller.textContent = invoiceData.seller || '[Vendedora]';
    previewDate.textContent = formatDate(invoiceData.date || today.toISOString().split('T')[0]);

    invoiceTableBody.innerHTML = '';
    const itemsToLoad = invoiceData.items || [];

    if (itemsToLoad.length > 0) {
        itemsToLoad.forEach(item => {
            const newRow = document.createElement('tr');
            newRow.innerHTML = `
                <td><input type="text" class="table-input" data-field="code" value="${item.code || ''}" placeholder="Código"></td>
                <td><input type="text" class="table-input" data-field="quantity" value="${item.quantity || ''}" placeholder="Cantidad"></td>
                <td><input type="text" class="table-input" data-field="detail" value="${item.detail || ''}" placeholder="Detalle"></td>
                <td><input type="text" class="table-input" data-field="observations" value="${item.observations || ''}" placeholder="Observaciones"></td>
            `;
            invoiceTableBody.appendChild(newRow);
        });
    }

    addTableRow();

    const tableInputs = document.querySelectorAll('.table-input');
    tableInputs.forEach(input => {
        input.addEventListener('input', saveCurrentToLocalStorage);
        input.addEventListener('keydown', handleEnterKey);
    });
}

function loadCurrentFromLocalStorage() {
    const savedData = localStorage.getItem(CURRENT_INVOICE_KEY);

    if (savedData) {
        const invoiceData = JSON.parse(savedData);
        loadInvoiceData(invoiceData);
        showStatus('Factura actual cargada automáticamente', 'success');
    } else {
        const initialData = {
            clientName: '',
            date: today.toISOString().split('T')[0],
            seller: '',
            items: []
        };
        loadInvoiceData(initialData);
        showStatus('Lista para comenzar una nueva factura', 'info');
    }
}

// --- Gestión de Historial ---

function getSavedInvoices() {
    const saved = localStorage.getItem(SAVED_INVOICES_KEY);
    return saved ? JSON.parse(saved) : {};
}

function saveInvoiceToHistory() {
    const invoiceData = getCurrentInvoiceData();

    if (!invoiceData.clientName) {
        showStatus('Debe ingresar un Nombre de Cliente para guardar la factura.', 'danger');
        return;
    }

    const id = Date.now().toString();
    const savedInvoices = getSavedInvoices();

    invoiceData.id = id;
    invoiceData.savedAt = new Date().toISOString();

    savedInvoices[id] = invoiceData;
    localStorage.setItem(SAVED_INVOICES_KEY, JSON.stringify(savedInvoices));

    renderSavedInvoicesList();
    showStatus(`Factura "${invoiceData.clientName}" guardada en el historial.`, 'success');
}

function loadInvoiceFromHistory(id) {
    const savedInvoices = getSavedInvoices();
    const invoiceData = savedInvoices[id];

    if (invoiceData) {
        saveCurrentToLocalStorage();
        loadInvoiceData(invoiceData);
        showStatus(`Factura de "${invoiceData.clientName}" cargada para edición.`, 'info');
    }
}

function deleteInvoiceFromHistory(id) {
    if (confirm('¿Está seguro de que desea eliminar permanentemente esta factura?')) {
        const savedInvoices = getSavedInvoices();
        delete savedInvoices[id];
        localStorage.setItem(SAVED_INVOICES_KEY, JSON.stringify(savedInvoices));
        renderSavedInvoicesList();
        showStatus('Factura eliminada del historial.', 'warning');
    }
}

function renderSavedInvoicesList() {
    const savedInvoices = getSavedInvoices();
    const invoiceKeys = Object.keys(savedInvoices).sort((a, b) => b - a);

    savedInvoicesList.innerHTML = '';

    if (invoiceKeys.length === 0) {
        savedInvoicesList.innerHTML = '<li style="text-align: center; color: #999; justify-content: center;">No hay facturas guardadas.</li>';
        return;
    }

    invoiceKeys.forEach(id => {
        const data = savedInvoices[id];
        const date = new Date(data.savedAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });

        const listItem = document.createElement('li');
        listItem.setAttribute('data-id', id);

        listItem.innerHTML = `
            <span>
                <strong>${data.clientName || 'Sin Nombre'}</strong> <span style="font-size: 0.9em; color: #666;">(Guardada el ${date})</span>
            </span>
            <button class="btn btn-small btn-secondary load-btn" data-id="${id}">Cargar</button>
            <button class="btn btn-small btn-danger-small delete-btn" data-id="${id}">X</button>
        `;

        listItem.querySelector('.load-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            loadInvoiceFromHistory(id);
        });
        listItem.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteInvoiceFromHistory(id);
        });

        savedInvoicesList.appendChild(listItem);
    });
}

// --- Lógica de la Tabla y Formulario ---

function addTableRow() {
    const newRow = document.createElement('tr');
    newRow.innerHTML = `
        <td><input type="text" class="table-input" data-field="code" placeholder="Código"></td>
        <td><input type="text" class="table-input" data-field="quantity" placeholder="Cantidad"></td>
        <td><input type="text" class="table-input" data-field="detail" placeholder="Detalle"></td>
        <td><input type="text" class="table-input" data-field="observations" placeholder="Observaciones"></td>
    `;
    invoiceTableBody.appendChild(newRow);

    const inputs = newRow.querySelectorAll('.table-input');
    inputs.forEach(input => {
        input.addEventListener('input', saveCurrentToLocalStorage);
        input.addEventListener('keydown', handleEnterKey);
    });

    saveCurrentToLocalStorage();
}

function handleEnterKey(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        const currentRow = e.target.closest('tr');
        const rows = Array.from(invoiceTableBody.querySelectorAll('tr'));
        const isLastRow = rows.indexOf(currentRow) === rows.length - 1;

        if (isLastRow) {
            addTableRow();
            const lastRow = invoiceTableBody.lastElementChild;
            const firstInput = lastRow.querySelector('input');
            firstInput.focus();
        } else {
            const inputs = Array.from(currentRow.querySelectorAll('input'));
            const currentInputIndex = inputs.indexOf(e.target);

            if (currentInputIndex < inputs.length - 1) {
                inputs[currentInputIndex + 1].focus();
            } else {
                const nextRow = rows[rows.indexOf(currentRow) + 1];
                if (nextRow) {
                    nextRow.querySelector('input').focus();
                }
            }
        }
    }
}

function clearAllData() {
    if (confirm('¿Está seguro de que desea limpiar la factura actual?')) {
        const initialData = {
            clientName: '',
            date: today.toISOString().split('T')[0],
            seller: '',
            items: []
        };
        loadInvoiceData(initialData);
        localStorage.removeItem(CURRENT_INVOICE_KEY);
        showStatus('Factura actual limpiada. Lista para empezar.', 'success');
    }
}

// --- Lógica de Generación de PDF (Paginación 12/20) ---

function generateMultiPageHtml(invoiceData) {
    const items = invoiceData.items.filter(item =>
        item.code || item.quantity || item.detail || item.observations
    );

    let totalPages = 0;
    let remainingItems = items.length;

    if (remainingItems > 0) {
        totalPages = 1;
        remainingItems -= MAX_ROWS_PAGE_1;

        if (remainingItems > 0) {
            totalPages += Math.ceil(remainingItems / MAX_ROWS_REST);
        }
    } else {
        return '';
    }

    let htmlContent = '';
    let itemIndex = 0;

    const mainHeaderHtml = document.querySelector('.invoice-main-header').outerHTML;
    const detailHtmlTemplate = document.querySelector('.invoice-details').outerHTML;
    const tableHeaderHtml = document.querySelector('.invoice-table thead').outerHTML;

    const clientName = invoiceData.clientName || '[Nombre del cliente]';
    const dateStr = formatDate(invoiceData.date);
    const seller = invoiceData.seller || '[Vendedora]';

    for (let page = 0; page < totalPages; page++) {
        const isFirstPage = (page === 0);
        const maxRows = isFirstPage ? MAX_ROWS_PAGE_1 : MAX_ROWS_REST;

        const pageItems = items.slice(itemIndex, itemIndex + maxRows);
        itemIndex += pageItems.length;

        let tableBodyHtml = '<tbody>';

        pageItems.forEach(item => {
            tableBodyHtml += `
                <tr>
                    <td>${item.code || '&nbsp;'}</td>
                    <td>${item.quantity || '&nbsp;'}</td>
                    <td>${item.detail || '&nbsp;'}</td>
                    <td>${item.observations || '&nbsp;'}</td>
                </tr>
            `;
        });

        if (page === totalPages - 1) {
            const emptyRows = maxRows - pageItems.length;
            for (let i = 0; i < emptyRows; i++) {
                tableBodyHtml += `
                    <tr>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                    </tr>
                `;
            }
        }

        tableBodyHtml += '</tbody>';

        let headerContent = '';
        let detailContent = '';
        let pageNumberHtml = '';
        let pageClass = '';

        if (isFirstPage) {
            headerContent = mainHeaderHtml;
            detailContent = detailHtmlTemplate
                .replace('[Nombre del cliente]', clientName)
                .replace('[Fecha]', dateStr)
                .replace('[Vendedora]', seller);
            pageNumberHtml = `<p style="text-align: right; margin-bottom: 5px; margin-top: 0; font-size: 12px;">Página ${page + 1} de ${totalPages}</p>`;
            pageClass = '';
        } else {
            headerContent = '';
            detailContent = '';
            pageNumberHtml = `<p style="text-align: right; margin-bottom: 5px; margin-top: 0; font-size: 12px;">Página ${page + 1} de ${totalPages}</p>`;
            pageClass = 'page-content-only';
        }

        const pageHtml = `
            <div class="invoice-page ${pageClass}" style="width: 210mm; min-height: 297mm; padding: 20mm; background-color: white; color: #000; font-family: Arial, sans-serif;">
                ${headerContent}
                ${detailContent}
                
                ${pageNumberHtml}

                <table class="invoice-table" style="width: 100%; border-collapse: collapse; margin-bottom: 20px; color: #000; font-size: 14px; margin-top: 0;">
                    ${tableHeaderHtml}
                    ${tableBodyHtml}
                </table>
            </div>
        `;
        htmlContent += pageHtml;
    }

    return htmlContent;
}

async function downloadAsPDF() {
    const { jsPDF } = window.jspdf;
    const invoiceData = getCurrentInvoiceData();

    if (invoiceData.items.length === 0) {
        showStatus('No hay productos para generar el PDF.', 'danger');
        return;
    }

    const multiPageHtml = generateMultiPageHtml(invoiceData);

    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.left = '-9999px';
    tempContainer.style.width = '210mm';
    tempContainer.innerHTML = multiPageHtml;
    document.body.appendChild(tempContainer);

    const pages = tempContainer.querySelectorAll('.invoice-page');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = 210;
    const pdfHeight = 297;

    try {
        for (let i = 0; i < pages.length; i++) {
            const pageElement = pages[i];

            const canvas = await html2canvas(pageElement, {
                scale: 2,
                useCORS: true,
                logging: false,
                width: 794,
            });

            const imgData = canvas.toDataURL('image/png');

            if (i > 0) {
                pdf.addPage();
            }

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        }

        pdf.save(`factura-${invoiceData.clientName || 'cliente'}.pdf`);
        showStatus('PDF descargado correctamente', 'success');

    } catch (error) {
        console.error('Error al generar PDF:', error);
        showStatus('Error al generar el PDF', 'danger');
    } finally {
        document.body.removeChild(tempContainer);
    }
}

async function downloadAsJPG() {
    const element = document.getElementById('invoice-preview');

    try {
        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            logging: false
        });

        const link = document.createElement('a');
        link.download = `factura-${clientNameInput.value || 'cliente'}.jpg`;
        link.href = canvas.toDataURL('image/jpeg', 0.9);
        link.click();

        showStatus('JPG descargado correctamente', 'success');
    } catch (error) {
        console.error('Error al generar JPG:', error);
        showStatus('Error al generar el JPG', 'danger');
    }
}

// --- Event Listeners y Carga Inicial ---

clientNameInput.addEventListener('input', function () {
    previewClientName.textContent = this.value || '[Nombre del cliente]';
    saveCurrentToLocalStorage();
});

invoiceDateInput.addEventListener('change', function () {
    const date = new Date(this.value);
    previewDate.textContent = formatDate(date);
    saveCurrentToLocalStorage();
});

sellerInput.addEventListener('input', function () {
    previewSeller.textContent = this.value || '[Vendedora]';
    saveCurrentToLocalStorage();
});

addRowButton.addEventListener('click', addTableRow);
clearAllButton.addEventListener('click', clearAllData);
downloadPdfButton.addEventListener('click', downloadAsPDF);
downloadJpgButton.addEventListener('click', downloadAsJPG);
saveInvoiceButton.addEventListener('click', saveInvoiceToHistory);

document.addEventListener('DOMContentLoaded', () => {
    loadCurrentFromLocalStorage();
    renderSavedInvoicesList();
});

setInterval(saveCurrentToLocalStorage, 10000);