// =================== POO ===================

class Cuenta {
    constructor(saldo = 0) {
        this._saldo = saldo;
        this.movimientos = [];
    }

    consignar(monto) {
        if (monto > 0) {
            this._saldo += monto;
            this.registrar("Consignación", monto);
        }
    }

    registrar(tipo, monto) {
        this.movimientos.push({
            tipo,
            monto,
            fecha: new Date().toLocaleString()
        });
    }

    verMovimientos() {
        return this.movimientos;
    }
}

class CuentaAhorros extends Cuenta {
    retirar(monto) {
        let interes = monto * 0.015;
        let total = monto + interes;

        if (total <= this._saldo) {
            this._saldo -= total;
            this.registrar("Retiro (Ahorros)", total);
        } else {
            alert("Fondos insuficientes");
        }
    }
}

class CuentaCorriente extends Cuenta {
    retirar(monto) {
        let limite = this._saldo * 1.2;

        if (monto <= limite) {
            this._saldo -= monto;
            this.registrar("Retiro (Corriente)", monto);
        } else {
            alert("Supera sobregiro");
        }
    }
}

class TarjetaCredito {
    constructor(cupo = 5000) {
        this.cupoTotal = cupo;
        this.cupoDisponible = cupo;
        this.movimientos = [];
    }

    calcularTasa(cuotas) {
        if (cuotas <= 2) return 0;
        if (cuotas <= 6) return 0.019;
        return 0.023;
    }

    calcularCuota(capital, cuotas) {
        if (cuotas <= 0) return 0;
        let tasa = this.calcularTasa(cuotas);
        if (tasa === 0) return capital / cuotas;
        
        let numerador = capital * tasa;
        let denominador = 1 - Math.pow(1 + tasa, -cuotas);
        return numerador / denominador;
    }

    comprar(monto, descripcion, cuotas = 1) {
        if (monto <= this.cupoDisponible) {
            this.cupoDisponible -= monto;
            let cuotaMensual = this.calcularCuota(monto, cuotas);
            let tasa = this.calcularTasa(cuotas);
            let tasaTexto = tasa === 0 ? "Sin interés" : (tasa * 100).toFixed(1) + "% mensual";
            
            this.movimientos.push({
                tipo: `Compra: ${descripcion}`,
                monto: monto,
                cuotas: cuotas,
                cuotaMensual: cuotaMensual,
                tasa: tasaTexto,
                fecha: new Date().toLocaleString()
            });
            return true;
        }
        return false;
    }
}

class Cliente {
    constructor(nombre, usuario, password, cedula = "", celular = "", email = "", tipoCuenta = "ahorros") {
        this.cedula = cedula;
        this.nombre = nombre;
        this.celular = celular;
        this.email = email;
        this.usuario = usuario;
        this.password = password;
        this.intentos = 0;
        this.bloqueado = false;
        this.tipoCuenta = tipoCuenta;
        this.cuenta = tipoCuenta === "corriente" ? new CuentaCorriente(1000) : new CuentaAhorros(1000);
        this.tarjetaCredito = null;
    }
}

// =================== DATA ===================

function guardarEnStorage() {
    localStorage.setItem("usuarios_bank", JSON.stringify(usuarios));
}

function cargarUsuarios() {
    const datosRaw = JSON.parse(localStorage.getItem("usuarios_bank")) || [];
    // Rehidratamos los objetos para recuperar sus métodos de clase
    return datosRaw.map(u => {
        let cliente = new Cliente(u.nombre, u.usuario, u.password, u.cedula || "", u.celular || "", u.email || "", u.tipoCuenta || "ahorros");
        cliente.intentos = u.intentos || 0;
        cliente.bloqueado = u.bloqueado || false;
        // Restauramos el estado de la cuenta
        if (u.cuenta) {
            cliente.cuenta._saldo = u.cuenta._saldo;
            cliente.cuenta.movimientos = u.cuenta.movimientos || [];
        }
        if (u.tarjetaCredito) {
            cliente.tarjetaCredito = new TarjetaCredito(u.tarjetaCredito.cupoTotal);
            cliente.tarjetaCredito.cupoDisponible = u.tarjetaCredito.cupoDisponible;
            cliente.tarjetaCredito.movimientos = u.tarjetaCredito.movimientos || [];
        }
        return cliente;
    });
}

let usuarios = cargarUsuarios();
let usuarioActual = null;

// =================== UI ===================

function mostrarLogin() {
    document.getElementById("login").classList.remove("hidden");
    document.getElementById("registro").classList.add("hidden");
}

function mostrarRegistro() {
    document.getElementById("registro").classList.remove("hidden");
    document.getElementById("login").classList.add("hidden");
}

function limpiarErrores() {
    document.querySelectorAll('input').forEach(input => {
        input.classList.remove('error-input');
    });
}

// =================== REGISTRO ===================

function registrar() {
    let cedula = document.getElementById("cedula").value.trim();
    let nombre = document.getElementById("nombre").value.trim();
    let celular = document.getElementById("celular").value.trim();
    let email = document.getElementById("email").value.trim();
    let user = document.getElementById("usuario").value.trim();
    let tipoCuenta = document.getElementById("tipoCuenta").value;
    let pass = document.getElementById("password").value;
    let confirmPass = document.getElementById("confirmPassword").value;

    limpiarErrores();

    // Validaciones
    if (!cedula || !nombre || !celular || !email || !user || !pass || !confirmPass) {
        if (!cedula) document.getElementById("cedula").classList.add("error-input");
        if (!nombre) document.getElementById("nombre").classList.add("error-input");
        if (!celular) document.getElementById("celular").classList.add("error-input");
        if (!email) document.getElementById("email").classList.add("error-input");
        if (!user) document.getElementById("usuario").classList.add("error-input");
        if (!pass) document.getElementById("password").classList.add("error-input");
        if (!confirmPass) document.getElementById("confirmPassword").classList.add("error-input");
        return alert("Por favor completa todos los campos");
    }

    // Validar que las contraseñas coincidan
    if (pass !== confirmPass) {
        document.getElementById("password").classList.add("error-input");
        document.getElementById("confirmPassword").classList.add("error-input");
        return alert("Las contraseñas no coinciden");
    }

    // Validar que el usuario sea único
    if (usuarios.find(u => u.usuario === user)) {
        document.getElementById("usuario").classList.add("error-input");
        return alert("El nombre de usuario ya existe");
    }

    // Crear nuevo cliente
    let cliente = new Cliente(nombre, user, pass, cedula, celular, email, tipoCuenta);
    usuarios.push(cliente);
    guardarEnStorage();

    alert("¡Usuario registrado con éxito! Ahora puedes iniciar sesión.");

    // Limpiar los campos del formulario de registro
    document.getElementById("cedula").value = "";
    document.getElementById("nombre").value = "";
    document.getElementById("celular").value = "";
    document.getElementById("email").value = "";
    document.getElementById("usuario").value = "";
    document.getElementById("password").value = "";
    document.getElementById("confirmPassword").value = "";
    document.getElementById("tipoCuenta").value = "ahorros";

    // Redirigir automáticamente al login
    mostrarLogin();
}

// =================== LOGIN ===================

function login() {
    const userEl = document.getElementById("loginUser");
    const passEl = document.getElementById("loginPass");
    const btnText = document.getElementById("btnText");
    const spinner = document.getElementById("spinner");
    const btn = document.getElementById("btnLogin");

    limpiarErrores();

    if (!userEl.value || !passEl.value) {
        if (!userEl.value) userEl.classList.add("error-input");
        if (!passEl.value) passEl.classList.add("error-input");
        return;
    }

    // Activar estado de carga
    btnText.classList.add("hidden");
    spinner.classList.remove("hidden");
    btn.disabled = true;

    // Simular latencia de red (1.5 segundos)
    setTimeout(() => {
        let cliente = usuarios.find(u => u.usuario === userEl.value);

        if (!cliente) {
            userEl.classList.add("error-input");
            restaurarBoton();
            return alert("El usuario no existe");
        }

        if (cliente.bloqueado) {
            restaurarBoton();
            return alert("Cuenta bloqueada por seguridad");
        }

        if (cliente.password === passEl.value) {
            usuarioActual = cliente;
            entrarPanel();
            restaurarBoton();
        } else {
            cliente.intentos++;
            passEl.classList.add("error-input");
            document.getElementById("intentos").innerText = "Intentos: " + cliente.intentos;
            if (cliente.intentos >= 3) cliente.bloqueado = true;
            guardarEnStorage();
            restaurarBoton();
        }
    }, 1500);

    function restaurarBoton() {
        btnText.classList.remove("hidden");
        spinner.classList.add("hidden");
        btn.disabled = false;
    }
}

// =================== PANEL ===================

function entrarPanel() {
    document.getElementById("login").classList.add("hidden");
    document.getElementById("registro").classList.add("hidden");
    document.getElementById("panel").classList.remove("hidden");

    document.getElementById("bienvenida").innerText =
        "Bienvenido " + usuarioActual.nombre;
    
    let tipoCuentaText = usuarioActual.tipoCuenta === "corriente" ? "Cuenta Corriente" : "Cuenta de Ahorros";
    document.getElementById("tipoCuentaInfo").innerText = tipoCuentaText;

    actualizarSaldo();
    actualizarSeccionTarjeta();
    cargarPerfilUsuario();
    verMovimientos();
}

function actualizarSaldo() {
    document.getElementById("saldo").innerText =
        usuarioActual.cuenta._saldo;
}

function actualizarSeccionTarjeta() {
    const compraDiv = document.getElementById("compra-tarjeta");
    
    if (!usuarioActual.tarjetaCredito) {
        // No tiene tarjeta - mostrar opción de adquirirla
        let container = document.getElementById("seccion-tarjeta");
        container.innerHTML = `
            <div class="acquire-card-banner" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 2rem; border-radius: 12px; color: white; text-align: center; margin: 1.5rem 0;">
                <h3 style="margin: 0 0 0.5rem 0;">💳 Tarjeta de Crédito</h3>
                <p style="margin: 0 0 1rem 0; opacity: 0.95;">Obtén un cupo de $5,000 para tus compras a cuotas.</p>
                <button class="btn-primary" onclick="adquirirTarjeta()" style="width: auto; padding: 0.8rem 2rem; background: white; color: #667eea; font-weight: 600; border: none;">Adquirir Ahora</button>
            </div>
        `;
        compraDiv.classList.add("hidden");
    } else {
        // Tiene tarjeta - mostrar detalles y opción de compra
        let container = document.getElementById("seccion-tarjeta");
        container.innerHTML = `
            <div class="credit-card-section" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 1.5rem; border-radius: 12px; color: white; margin: 1.5rem 0;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <p style="margin: 0; opacity: 0.9; font-size: 0.9rem;">VISA Crédito</p>
                        <p style="margin: 0.5rem 0 0 0; font-size: 1.3rem; font-weight: bold;">**** **** **** 4242</p>
                    </div>
                    <div style="text-align: right;">
                        <p style="margin: 0; opacity: 0.9; font-size: 0.9rem;">Cupo Disponible</p>
                        <p style="margin: 0.5rem 0 0 0; font-size: 1.8rem; font-weight: bold;">$${usuarioActual.tarjetaCredito.cupoDisponible.toLocaleString('es-CO')}</p>
                    </div>
                </div>
            </div>
        `;
        compraDiv.classList.remove("hidden");
    }
}

function adquirirTarjeta() {
    usuarioActual.tarjetaCredito = new TarjetaCredito();
    guardarEnStorage();
    actualizarSeccionTarjeta();
    alert("¡Felicidades! Tu tarjeta de crédito ha sido activada.\n\nCupo: $5,000");
}


function comprarConTarjeta() {
    let monto = Number(document.getElementById("montoCompra").value);
    let desc = document.getElementById("descCompra").value.trim();
    let cuotas = Number(document.getElementById("cuotasCompra").value);

    // Validaciones
    if (!monto || monto <= 0) {
        alert("Ingresa un monto válido");
        return;
    }
    
    if (!desc) {
        alert("Describe qué deseas comprar");
        return;
    }
    
    if (!cuotas || cuotas < 1 || cuotas > 12) {
        alert("Las cuotas deben estar entre 1 y 12");
        return;
    }

    // Intentar hacer la compra
    if (usuarioActual.tarjetaCredito.comprar(monto, desc, cuotas)) {
        let cuotaMensual = usuarioActual.tarjetaCredito.calcularCuota(monto, cuotas);
        let tasa = usuarioActual.tarjetaCredito.calcularTasa(cuotas);
        let tasaTexto = tasa === 0 ? "Sin interés" : (tasa * 100).toFixed(1) + "%";
        
        // Limpiar campos
        document.getElementById("montoCompra").value = "";
        document.getElementById("descCompra").value = "";
        document.getElementById("cuotasCompra").value = "1";
        
        // Actualizar vistas
        actualizarSeccionTarjeta();
        verMovimientos();
        guardarEnStorage();
        
        // Mostrar confirmación
        alert(`✅ Compra registrada exitosamente\n\nMonto: $${monto.toLocaleString('es-CO')}\nCuotas: ${cuotas}\nTasa: ${tasaTexto}\nCuota Mensual: $${cuotaMensual.toLocaleString('es-CO', {minimumFractionDigits: 2})}`);
    } else {
        alert("❌ No tienes cupo disponible para esta compra");
    }
}

// =================== OPERACIONES ===================

function consignar() {
    let monto = Number(document.getElementById("monto").value);
    if (monto <= 0) {
        alert("Ingresa un monto válido");
        return;
    }
    usuarioActual.cuenta.consignar(monto);
    document.getElementById("monto").value = "";
    actualizarSaldo();
    verMovimientos();
    guardarEnStorage();
    alert("Consignación realizada exitosamente");
}

function retirar() {
    let monto = Number(document.getElementById("monto").value);
    if (monto <= 0) {
        alert("Ingresa un monto válido");
        return;
    }
    let saldoAnterior = usuarioActual.cuenta._saldo;
    usuarioActual.cuenta.retirar(monto);
    if (usuarioActual.cuenta._saldo < saldoAnterior) {
        document.getElementById("monto").value = "";
        actualizarSaldo();
        verMovimientos();
        guardarEnStorage();
        alert("Retiro realizado exitosamente");
    }
}

function verMovimientos() {
    let lista = usuarioActual.cuenta.verMovimientos();

    if (usuarioActual.tarjetaCredito) {
        lista = [...lista, ...usuarioActual.tarjetaCredito.movimientos];
    }

    if (lista.length === 0) {
        document.getElementById("movimientos").innerHTML = "<p style='text-align:center; padding:20px; color:#64748b;'>No hay movimientos aún.</p>";
        return;
    }

    // Ordenar por fecha descendente
    lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    let html = `
        <table class="movimientos-table">
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Descripción</th>
                    <th>Monto</th>
                    <th style="font-size: 0.9rem;">Detalles</th>
                </tr>
            </thead>
            <tbody>
    `;

    lista.forEach(m => {
        const esIngreso = m.tipo === "Consignación";
        const esCompra = m.tipo.startsWith("Compra");
        const claseMonto = esIngreso ? "monto-positivo" : "monto-negativo";
        const icono = esIngreso ? "📥" : (esCompra ? "🛍️" : "📤");
        
        let detalles = "-";
        if (esCompra && m.cuotas) {
            detalles = `${m.cuotas} cuotas de $${m.cuotaMensual.toLocaleString('es-CO', {minimumFractionDigits: 2})} | ${m.tasa}`;
        }
        
        html += `
            <tr>
                <td><small>${m.fecha}</small></td>
                <td><span class="mov-icon">${icono}</span> ${m.tipo}</td>
                <td class="${claseMonto}">${esIngreso ? '+' : '-'}$${Number(m.monto).toLocaleString()}</td>
                <td style="font-size: 0.85rem; color: #64748b;">${detalles}</td>
            </tr>
        `;
    });

    html += "</tbody></table>";
    document.getElementById("movimientos").innerHTML = html;
}

// =================== LOGOUT ===================

function logout() {
    usuarioActual = null;
    document.getElementById("panel").classList.add("hidden");
    document.getElementById("login").classList.remove("hidden");
    document.getElementById("loginUser").value = "";
    document.getElementById("loginPass").value = "";
    document.getElementById("intentos").innerText = "";
    limpiarErrores();
    mostrarLogin();
}

// =================== PESTAÑAS DEL PANEL ===================

function mostrarPestana(nombrePestana) {
    // Ocultar todas las pestañas
    document.getElementById("transacciones").classList.add("hidden");
    document.getElementById("transferencias").classList.add("hidden");
    document.getElementById("perfil").classList.add("hidden");
    document.getElementById("seguridad").classList.add("hidden");
    
    // Mostrar la pestaña seleccionada
    document.getElementById(nombrePestana).classList.remove("hidden");
    
    // Actualizar botones activos
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.remove("active");
    });
    event.target.classList.add("active");
    
    // Actualizar datos si es necesario
    if (nombrePestana === "perfil") {
        cargarPerfilUsuario();
    }
}

// =================== TRANSFERENCIAS ===================

function actualizarDestinoTransferencia() {
    let tipoDestino = document.getElementById("tipoDestino").value;
    let html = "";
    
    if (tipoDestino === "mismo") {
        let tipoCuentaActual = usuarioActual.tipoCuenta;
        let tipoCuentaOtra = tipoCuentaActual === "ahorros" ? "corriente" : "ahorros";
        let nombreCuentaOtra = tipoCuentaOtra === "ahorros" ? "Cuenta de Ahorros" : "Cuenta Corriente";
        
        html = `
            <div class="form-group">
                <label>Transferir a:</label>
                <p style="background: #f1f5f9; padding: 0.8rem; border-radius: 8px; margin: 0.5rem 0 1rem 0;">
                    ${nombreCuentaOtra}
                </p>
            </div>
        `;
    } else {
        html = `
            <div class="form-group">
                <label>Usuario destinatario</label>
                <input type="text" id="usuarioDestino" placeholder="Ingresa el usuario">
            </div>
        `;
    }
    
    document.getElementById("destinoTransferencia").innerHTML = html;
}

function ejecutarTransferencia() {
    let monto = Number(document.getElementById("montoTransferencia").value);
    let tipoDestino = document.getElementById("tipoDestino").value;
    
    if (!monto || monto <= 0) {
        alert("Ingresa un monto válido");
        return;
    }
    
    if (monto > usuarioActual.cuenta._saldo) {
        alert("Fondos insuficientes");
        return;
    }
    
    if (tipoDestino === "mismo") {
        // Transferencia entre propias cuentas
        let saldoAnterior = usuarioActual.cuenta._saldo;
        usuarioActual.cuenta._saldo -= monto;
        usuarioActual.cuenta.registrar("Transferencia (Salida)", monto);
        
        alert("Transferencia realizada exitosamente a tu otra cuenta");
        document.getElementById("montoTransferencia").value = "";
    } else {
        let usuarioDestino = document.getElementById("usuarioDestino").value.trim();
        if (!usuarioDestino) {
            alert("Ingresa el usuario destinatario");
            return;
        }
        
        let clienteDestino = usuarios.find(u => u.usuario === usuarioDestino);
        if (!clienteDestino) {
            alert("El usuario no existe");
            return;
        }
        
        if (clienteDestino.usuario === usuarioActual.usuario) {
            alert("No puedes transferir a tu propia cuenta");
            return;
        }
        
        // Realizar transferencia
        usuarioActual.cuenta._saldo -= monto;
        usuarioActual.cuenta.registrar("Transferencia a " + usuarioDestino, monto);
        
        clienteDestino.cuenta._saldo += monto;
        clienteDestino.cuenta.registrar("Transferencia de " + usuarioActual.usuario, monto);
        
        guardarEnStorage();
        alert("Transferencia de $" + monto.toLocaleString() + " enviada a " + usuarioDestino);
        document.getElementById("montoTransferencia").value = "";
        document.getElementById("usuarioDestino").value = "";
    }
    
    actualizarSaldo();
    verMovimientos();
    guardarEnStorage();
}

// =================== PERFIL Y SEGURIDAD ===================

function cargarPerfilUsuario() {
    document.getElementById("perfil_cedula").value = usuarioActual.cedula;
    document.getElementById("perfil_nombre").value = usuarioActual.nombre;
    document.getElementById("perfil_celular").value = usuarioActual.celular;
    document.getElementById("perfil_email").value = usuarioActual.email;
    document.getElementById("perfil_tipoCuenta").value = usuarioActual.tipoCuenta === "corriente" ? "Cuenta Corriente" : "Cuenta de Ahorros";
}

function guardarPerfil() {
    let nombre = document.getElementById("perfil_nombre").value.trim();
    let celular = document.getElementById("perfil_celular").value.trim();
    let email = document.getElementById("perfil_email").value.trim();
    
    if (!nombre || !celular || !email) {
        alert("Completa todos los campos");
        return;
    }
    
    usuarioActual.nombre = nombre;
    usuarioActual.celular = celular;
    usuarioActual.email = email;
    
    guardarEnStorage();
    alert("Perfil actualizado exitosamente");
    document.getElementById("bienvenida").innerText = "Bienvenido " + usuarioActual.nombre;
}

function cambiarContrasena() {
    let passActual = document.getElementById("pass_actual").value;
    let passNueva = document.getElementById("pass_nueva").value;
    let passConfirmar = document.getElementById("pass_confirmar").value;
    
    if (!passActual || !passNueva || !passConfirmar) {
        alert("Completa todos los campos");
        return;
    }
    
    if (passActual !== usuarioActual.password) {
        alert("La contraseña actual es incorrecta");
        return;
    }
    
    if (passNueva !== passConfirmar) {
        alert("Las contraseñas nuevas no coinciden");
        return;
    }
    
    if (passNueva === passActual) {
        alert("La nueva contraseña debe ser diferente a la actual");
        return;
    }
    
    usuarioActual.password = passNueva;
    guardarEnStorage();
    
    document.getElementById("pass_actual").value = "";
    document.getElementById("pass_nueva").value = "";
    document.getElementById("pass_confirmar").value = "";
    
    alert("Contraseña cambiada exitosamente");
}