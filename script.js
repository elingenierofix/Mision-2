// ===========================================
// SCRIPT PARA EL INGENIERO I-FIX
// ===========================================

// Manejar el envío del formulario de contacto
document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contactForm');
    
    if (contactForm) {
        contactForm.addEventListener('submit', function(event) {
            // Validar honeypot (campo anti-spam)
            const honeypot = document.getElementById('website').value;
            if (honeypot) {
                console.log('Spam detectado');
                event.preventDefault();
                return false;
            }
            
            // Validación básica del lado del cliente
            const nombre = document.getElementById('nombre').value.trim();
            const correo = document.getElementById('correo').value.trim();
            const asunto = document.getElementById('asunto').value;
            const mensaje = document.getElementById('mensaje').value.trim();
            const acepto = document.getElementById('acepto').checked;
            
            if (!nombre || !correo || !asunto || !mensaje || !acepto) {
                event.preventDefault();
                showNotification('Por favor, completa todos los campos obligatorios y acepta los términos.', 'error');
                return false;
            }
            
            // Validar formato de email (más estricto)
            const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(correo)) {
                event.preventDefault();
                showNotification('Por favor, ingresa un correo electrónico válido (ejemplo: usuario@dominio.com).', 'error');
                return false;
            }
            
            // Validar que no tenga caracteres problemáticos
            if (correo.includes(',') || correo.includes(';') || correo.includes(' ')) {
                event.preventDefault();
                showNotification('El correo electrónico no puede contener comas, puntos y comas o espacios. Ejemplo válido: usuario@dominio.com', 'error');
                return false;
            }
            
            // Configurar campos dinámicos de Formspree (sin comas)
            const replytoField = document.getElementById('replyto-field');
            if (replytoField) {
                replytoField.value = correo.trim(); // Eliminar espacios y caracteres extra
            }
            
            // Actualizar el campo _replyto en el formulario
            const replytoInputs = contactForm.querySelectorAll('input[name="_replyto"]');
            replytoInputs.forEach(input => {
                input.value = correo.trim(); // Eliminar espacios y caracteres extra
            });
            
            // Asegurar que el campo de email principal esté limpio
            const emailField = document.getElementById('correo');
            if (emailField) {
                emailField.value = correo.trim(); // Limpiar el campo de email
            }
            
            // Mostrar estado de carga
            const submitBtn = document.getElementById('submitBtn');
            const btnText = submitBtn.querySelector('.btn-text');
            const btnLoading = submitBtn.querySelector('.btn-loading');
            
            if (btnText && btnLoading) {
                submitBtn.disabled = true;
                btnText.style.display = 'none';
                btnLoading.style.display = 'inline';
            }
            
            // Intentar múltiples métodos de envío de email
            attemptEmailSending(nombre, correo, asunto, mensaje, telefono);
            
            // Restaurar estado del botón después de un tiempo
            setTimeout(() => {
                if (btnText && btnLoading) {
                    submitBtn.disabled = false;
                    btnText.style.display = 'inline';
                    btnLoading.style.display = 'none';
                }
            }, 5000);
        });
    }
});

// Función para probar la conectividad con Formspree
function testFormspreeConnection() {
    return fetch('https://formspree.io/f/mqagerbp', {
        method: 'HEAD',
        headers: {
            'Accept': 'application/json'
        }
    })
    .then(response => {
        console.log('Formspree connection test:', response.status);
        console.log('Formspree headers:', response.headers);
        return response.ok;
    })
    .catch(error => {
        console.error('Formspree connection failed:', error);
        return false;
    });
}

// Función para enviar un mensaje de prueba a Formspree
function testFormspreeSubmission() {
    const testData = new FormData();
    testData.append('nombre', 'Test Usuario');
    testData.append('correo', 'test@example.com');
    testData.append('asunto', 'Prueba de conexión');
    testData.append('mensaje', 'Este es un mensaje de prueba para verificar la conectividad con Formspree.');
    testData.append('_subject', '[El Ingeniero i-Fix] Mensaje de prueba');
    testData.append('_captcha', 'false');
    
    return fetch('https://formspree.io/f/mqagerbp', {
        method: 'POST',
        body: testData,
        headers: {
            'Accept': 'application/json'
        }
    })
    .then(response => {
        console.log('Formspree test submission:', response.status);
        return response.ok;
    })
    .catch(error => {
        console.error('Formspree test submission failed:', error);
        return false;
    });
}

// Función principal para intentar múltiples métodos de envío
function attemptEmailSending(nombre, correo, asunto, mensaje, telefono) {
    console.log('Iniciando envío de email...');
    
    // Método 1: Intentar EmailJS primero (más confiable)
    sendViaEmailJS(nombre, correo, asunto, mensaje, telefono)
        .then(success => {
            if (success) {
                handleEmailSuccess(nombre, asunto);
            } else {
                console.log('EmailJS falló, intentando Web3Forms...');
                // Método 2: Intentar Web3Forms como respaldo
                return sendViaWeb3Forms(nombre, correo, asunto, mensaje, telefono);
            }
        })
        .then(success => {
            if (success) {
                handleEmailSuccess(nombre, asunto);
            } else {
                console.log('Web3Forms falló, intentando Formspree...');
                // Método 3: Intentar Formspree como último recurso
                return sendViaFormspree(nombre, correo, asunto, mensaje, telefono);
            }
        })
        .then(success => {
            if (success) {
                handleEmailSuccess(nombre, asunto);
            } else {
                console.log('Todos los métodos de email fallaron, mostrando alternativa de WhatsApp...');
                handleEmailFailure(nombre, correo, asunto, mensaje);
            }
        })
        .catch(error => {
            console.error('Error en el envío de email:', error);
            handleEmailFailure(nombre, correo, asunto, mensaje);
        });
}

// Función para enviar via Formspree (corregida)
function sendViaFormspree(nombre, correo, asunto, mensaje, telefono) {
    // Limpiar el email para evitar duplicados
    const emailLimpio = correo.trim().replace(/[,;]/g, '');
    
    const formData = new FormData();
    formData.append('name', nombre); // Cambiar a 'name' en lugar de 'nombre'
    formData.append('email', emailLimpio); // Cambiar a 'email' en lugar de 'correo'
    formData.append('subject', asunto); // Cambiar a 'subject' en lugar de 'asunto'
    formData.append('message', mensaje); // Cambiar a 'message' en lugar de 'mensaje'
    if (telefono) formData.append('phone', telefono); // Cambiar a 'phone' en lugar de 'telefono'
    
    // Campos especiales de Formspree
    formData.append('_subject', `[El Ingeniero i-Fix] ${asunto} - ${nombre}`);
    formData.append('_replyto', emailLimpio);
    formData.append('_captcha', 'false');
    formData.append('_template', 'table');
    
    return fetch('https://formspree.io/f/mqagerbp', {
        method: 'POST',
        body: formData,
        headers: {
            'Accept': 'application/json'
        }
    })
    .then(response => {
        console.log('Formspree response:', response.status);
        if (response.ok) {
            return true;
        } else {
            return response.text().then(text => {
                console.error('Formspree error:', text);
                return false;
            });
        }
    })
    .catch(error => {
        console.error('Formspree network error:', error);
        return false;
    });
}

// Función para enviar via EmailJS
function sendViaEmailJS(nombre, correo, asunto, mensaje, telefono) {
    return new Promise((resolve) => {
        if (typeof emailjs === 'undefined') {
            console.log('EmailJS no está disponible');
            resolve(false);
            return;
        }
        
        const templateParams = {
            from_name: nombre,
            from_email: correo,
            subject: `[El Ingeniero i-Fix] ${asunto}`,
            message: `Nombre: ${nombre}\nEmail: ${correo}\nTeléfono: ${telefono || 'No proporcionado'}\nAsunto: ${asunto}\n\nMensaje:\n${mensaje}`,
            to_email: 'tu-email@dominio.com' // Reemplaza con tu email
        };
        
        // Usar IDs de ejemplo - reemplaza con los tuyos
        emailjs.send('service_1234567', 'template_abcdefg', templateParams)
            .then(function(response) {
                console.log('EmailJS success:', response.status, response.text);
                resolve(true);
            })
            .catch(function(error) {
                console.error('EmailJS error:', error);
                resolve(false);
            });
    });
}

// Función alternativa usando Web3Forms (más simple)
function sendViaWeb3Forms(nombre, correo, asunto, mensaje, telefono) {
    const formData = new FormData();
    formData.append('access_key', 'YOUR_WEB3FORMS_KEY'); // Reemplaza con tu clave
    formData.append('name', nombre);
    formData.append('email', correo);
    formData.append('subject', `[El Ingeniero i-Fix] ${asunto}`);
    formData.append('message', `Nombre: ${nombre}\nEmail: ${correo}\nTeléfono: ${telefono || 'No proporcionado'}\nAsunto: ${asunto}\n\nMensaje:\n${mensaje}`);
    if (telefono) formData.append('phone', telefono);
    
    return fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData
    })
    .then(response => {
        console.log('Web3Forms response:', response.status);
        return response.ok;
    })
    .catch(error => {
        console.error('Web3Forms error:', error);
        return false;
    });
}

// Función para manejar éxito del envío
function handleEmailSuccess(nombre, asunto) {
    showNotification('¡Mensaje enviado exitosamente! Te contactaremos pronto.', 'success');
    
    // Limpiar formulario
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.reset();
    }
    
    // Mostrar alternativa de WhatsApp después de 3 segundos
    setTimeout(() => {
        const whatsappMessage = `Hola, envié un mensaje desde el sitio web sobre: ${asunto}`;
        const whatsappUrl = `https://wa.me/573022197276?text=${encodeURIComponent(whatsappMessage)}`;
        
        showNotification('¿Prefieres contactarnos por WhatsApp?', 'info');
        
        // Crear enlace de WhatsApp
        setTimeout(() => {
            const whatsappNotification = document.createElement('div');
            whatsappNotification.className = 'notification info whatsapp-alternative';
            whatsappNotification.innerHTML = `
                <div style="margin-bottom: 10px;">💬 Contacta por WhatsApp:</div>
                <a href="${whatsappUrl}" target="_blank" style="color: white; text-decoration: underline; font-weight: bold;">
                    Abrir WhatsApp
                </a>
            `;
            
            document.body.appendChild(whatsappNotification);
            
            setTimeout(() => {
                whatsappNotification.classList.add('show');
            }, 100);
            
            setTimeout(() => {
                whatsappNotification.classList.remove('show');
                setTimeout(() => {
                    if (document.body.contains(whatsappNotification)) {
                        document.body.removeChild(whatsappNotification);
                    }
                }, 300);
            }, 5000);
        }, 1000);
    }, 3000);
}

// Función para manejar fallo del envío
function handleEmailFailure(nombre, correo, asunto, mensaje) {
    showNotification('No pudimos enviar el email. Te redirigimos a WhatsApp.', 'error');
    
    // Crear mensaje para WhatsApp
    const whatsappMessage = `Hola, soy ${nombre}.\n\nAsunto: ${asunto}\n\nMensaje: ${mensaje}\n\nEmail: ${correo}`;
    const whatsappUrl = `https://wa.me/573022197276?text=${encodeURIComponent(whatsappMessage)}`;
    
    // Mostrar botón de WhatsApp inmediatamente
    setTimeout(() => {
        const whatsappBtn = document.createElement('div');
        whatsappBtn.className = 'notification info whatsapp-fallback';
        whatsappBtn.innerHTML = `
            <div style="margin-bottom: 10px;">💬 Contacta por WhatsApp:</div>
            <a href="${whatsappUrl}" target="_blank" style="color: white; text-decoration: underline; font-weight: bold;">
                Abrir WhatsApp ahora
            </a>
        `;
        
        document.body.appendChild(whatsappBtn);
        
        setTimeout(() => {
            whatsappBtn.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            whatsappBtn.classList.remove('show');
            setTimeout(() => {
                if (document.body.contains(whatsappBtn)) {
                    document.body.removeChild(whatsappBtn);
                }
            }, 300);
        }, 10000);
    }, 2000);
}

// Función para mostrar notificaciones
function showNotification(message, type = 'success') {
    // Crear el elemento de notificación
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Agregar al body
    document.body.appendChild(notification);
    
    // Mostrar con animación
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    // Ocultar y remover después de 3 segundos
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// ===========================================
// FUNCIONALIDAD DEL CARRITO DE COMPRAS
// ===========================================

let cart = [];
let cartModal = null;
let customerModal = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Obtener referencias a los elementos
    cartModal = document.getElementById('cartModal');
    customerModal = document.getElementById('customerModal');
    const cartIcon = document.getElementById('cartIcon');
    const cartCount = document.getElementById('cartCount');
    const closeCart = document.getElementById('closeCart');
    const closeCustomer = document.getElementById('closeCustomer');
    const clearCart = document.getElementById('clearCart');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const backToCart = document.getElementById('backToCart');
    const customerForm = document.getElementById('customerForm');
    
    // Abrir modal del carrito
    if (cartIcon) {
        cartIcon.addEventListener('click', function() {
            updateCartDisplay();
            cartModal.classList.add('active');
        });
    }
    
    // Cerrar modal del carrito
    if (closeCart) {
        closeCart.addEventListener('click', function() {
            cartModal.classList.remove('active');
        });
    }
    
    // Cerrar modal del cliente
    if (closeCustomer) {
        closeCustomer.addEventListener('click', function() {
            customerModal.classList.remove('active');
        });
    }
    
    // Volver al carrito
    if (backToCart) {
        backToCart.addEventListener('click', function() {
            customerModal.classList.remove('active');
            cartModal.classList.add('active');
        });
    }
    
    // Vaciar carrito
    if (clearCart) {
        clearCart.addEventListener('click', function() {
            cart = [];
            updateCartCount();
            updateCartDisplay();
            showNotification('Carrito vaciado', 'success');
        });
    }
    
    // Proceder al checkout
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            if (cart.length === 0) {
                showNotification('El carrito está vacío', 'error');
                return;
            }
            cartModal.classList.remove('active');
            customerModal.classList.add('active');
        });
    }
    
    // Manejar envío del formulario del cliente
    if (customerForm) {
        customerForm.addEventListener('submit', function(event) {
            event.preventDefault();
            
            const name = document.getElementById('customerName').value;
            const phone = document.getElementById('customerPhone').value;
            const address = document.getElementById('customerAddress').value;
            
            if (!name || !phone) {
                showNotification('Por favor, completa todos los campos obligatorios', 'error');
                return;
            }
            
            // Generar mensaje de WhatsApp
            let message = `Hola, me gustaría hacer un pedido:\n\n`;
            
            cart.forEach(item => {
                message += `${item.quantity}x ${item.name} - $${item.price.toLocaleString()}\n`;
            });
            
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            message += `\nTotal: $${total.toLocaleString()}\n\n`;
            message += `Datos de contacto:\n`;
            message += `Nombre: ${name}\n`;
            message += `Teléfono: ${phone}\n`;
            if (address) {
                message += `Dirección: ${address}\n`;
            }
            
            // Número de WhatsApp de El Ingeniero i-Fix
            const whatsappNumber = '573022197276'; // Formato sin + y espacios
            const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
            
            // Abrir WhatsApp en nueva ventana
            window.open(whatsappUrl, '_blank');
            
            // Limpiar formulario y carrito
            customerForm.reset();
            cart = [];
            updateCartCount();
            
            // Cerrar modales
            customerModal.classList.remove('active');
            
            // Mostrar notificación
            showNotification('¡Pedido enviado por WhatsApp!', 'success');
        });
    }
});

// Función para agregar producto al carrito
function addToCart(productId, productName, price) {
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: productId,
            name: productName,
            price: price,
            quantity: 1
        });
    }
    
    updateCartCount();
    showNotification('Producto agregado al carrito', 'success');
}

// Actualizar el contador del carrito
function updateCartCount() {
    const cartCount = document.getElementById('cartCount');
    if (cartCount) {
        const total = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = total;
    }
}

// Actualizar la visualización del carrito
function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cartItems) {
        cartItems.innerHTML = '';
        
        if (cart.length === 0) {
            cartItems.innerHTML = '<p style="text-align: center; color: #6C757D; padding: 2rem;">El carrito está vacío</p>';
        } else {
            cart.forEach(item => {
                const cartItem = document.createElement('div');
                cartItem.className = 'cart-item';
                
                const itemTotal = item.price * item.quantity;
                
                cartItem.innerHTML = `
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-price">$${item.price.toLocaleString()} c/u</div>
                    </div>
                    <div class="cart-item-controls">
                        <div class="quantity-controls">
                            <button class="quantity-btn" onclick="decreaseQuantity('${item.id}')">-</button>
                            <span class="quantity">${item.quantity}</span>
                            <button class="quantity-btn" onclick="increaseQuantity('${item.id}')">+</button>
                        </div>
                        <button class="remove-item" onclick="removeFromCart('${item.id}')">🗑️</button>
                    </div>
                    <div class="cart-item-total">$${itemTotal.toLocaleString()}</div>
                `;
                
                cartItems.appendChild(cartItem);
            });
        }
    }
    
    if (cartTotal) {
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        cartTotal.textContent = total.toLocaleString();
    }
}

// Aumentar cantidad de un producto
function increaseQuantity(productId) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity++;
        updateCartDisplay();
        updateCartCount();
    }
}

// Disminuir cantidad de un producto
function decreaseQuantity(productId) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        if (item.quantity > 1) {
            item.quantity--;
        } else {
            cart = cart.filter(item => item.id !== productId);
        }
        updateCartDisplay();
        updateCartCount();
    }
}

// Remover producto del carrito
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartDisplay();
    updateCartCount();
    showNotification('Producto eliminado del carrito', 'success');
}

// ===========================================
// PESTAÑAS DEL CATÁLOGO
// ===========================================

document.addEventListener('DOMContentLoaded', function() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            
            // Remover clase active de todos los botones
            tabButtons.forEach(btn => btn.classList.remove('active'));
            
            // Agregar clase active al botón clickeado
            this.classList.add('active');
            
            // Mostrar/ocultar contenido según la categoría
            const catalogs = document.querySelectorAll('.catalog-content');
            catalogs.forEach(catalog => {
                if (catalog.id === category) {
                    catalog.style.display = 'block';
                } else {
                    catalog.style.display = 'none';
                }
            });
        });
    });
});

// ===========================================
// NAVEGACIÓN MÓVIL (HAMBURGUESA)
// ===========================================

document.addEventListener('DOMContentLoaded', function() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
        
        // Cerrar el menú cuando se hace clic en un enlace
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }
});

// ===========================================
// INFORMACIÓN PARA EL CHATBOT
// ===========================================

// Función para proporcionar información de contacto al chatbot
function getContactInfo() {
    return {
        whatsapp: '+57 302 219 7276',
        whatsappLink: 'https://wa.me/573022197276',
        location: 'Calle 9 # 4-22, Centro Comercial El Palacio, Local 95, Cúcuta',
        schedule: 'Lun-Sáb: 8:00 AM - 6:00 PM | Dom: 9:00 AM - 1:00 PM',
        services: [
            'Reparación de pantallas',
            'Reparación de placas',
            'Especialización iPhone',
            'Servicio Express',
            'Venta de accesorios',
            'Diagnóstico técnico'
        ]
    };
}

// Hacer la información disponible globalmente para el chatbot
window.ElIngenieroIFixInfo = getContactInfo();

// Función de diagnóstico para el formulario
function diagnoseFormIssue() {
    console.log('=== DIAGNÓSTICO DEL FORMULARIO ===');
    
    // Verificar elementos del formulario
    const form = document.getElementById('contactForm');
    const nombre = document.getElementById('nombre');
    const correo = document.getElementById('correo');
    const asunto = document.getElementById('asunto');
    const mensaje = document.getElementById('mensaje');
    const acepto = document.getElementById('acepto');
    
    console.log('Formulario encontrado:', !!form);
    console.log('Campo nombre:', !!nombre);
    console.log('Campo correo:', !!correo);
    console.log('Campo asunto:', !!asunto);
    console.log('Campo mensaje:', !!mensaje);
    console.log('Checkbox acepto:', !!acepto);
    
    // Probar conectividad con Formspree
    testFormspreeConnection().then(isConnected => {
        console.log('Formspree conectado:', isConnected);
        
        if (!isConnected) {
            showNotification('⚠️ Problema de conectividad con Formspree detectado. Usa WhatsApp como alternativa.', 'error');
        } else {
            console.log('✅ Formspree está funcionando correctamente');
            
            // Probar envío de formulario (opcional)
            if (confirm('¿Quieres probar el envío de un mensaje de prueba a Formspree?')) {
                testFormspreeSubmission().then(success => {
                    if (success) {
                        showNotification('✅ Prueba de Formspree exitosa. El formulario está funcionando.', 'success');
                    } else {
                        showNotification('❌ Prueba de Formspree falló. Revisa la configuración.', 'error');
                    }
                });
            }
        }
    });
    
    // Verificar configuración de Formspree
    console.log('URL Formspree:', 'https://formspree.io/f/mqagerbp');
    console.log('Configuración del formulario:');
    console.log('- Action:', document.getElementById('contactForm')?.action);
    console.log('- Method:', document.getElementById('contactForm')?.method);
    console.log('- Enctype:', document.getElementById('contactForm')?.enctype);
    console.log('=== FIN DIAGNÓSTICO ===');
}

// Ejecutar diagnóstico al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(diagnoseFormIssue, 2000);
    
    // Verificar si hay parámetros de éxito en la URL (después del envío de Formspree)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true' || window.location.hash === '#success') {
        showSuccessMessage();
    }
    
    // Limpiar automáticamente el campo de email
    const emailField = document.getElementById('correo');
    if (emailField) {
        emailField.addEventListener('input', function() {
            // Eliminar caracteres problemáticos mientras el usuario escribe
            let value = this.value;
            value = value.replace(/[,;]/g, ''); // Eliminar comas y puntos y comas
            value = value.trim(); // Eliminar espacios al inicio y final
            
            if (value !== this.value) {
                this.value = value;
                showNotification('Se eliminaron caracteres no válidos del email.', 'info');
            }
        });
        
        emailField.addEventListener('blur', function() {
            // Limpiar al salir del campo
            this.value = this.value.trim();
        });
    }
});

// Función para mostrar mensaje de éxito
function showSuccessMessage() {
    const successMessage = document.getElementById('successMessage');
    const contactForm = document.getElementById('contactForm');
    
    if (successMessage && contactForm) {
        contactForm.style.display = 'none';
        successMessage.style.display = 'block';
        
        // Scroll suave hacia el mensaje
        successMessage.scrollIntoView({ behavior: 'smooth' });
        
        // Mostrar notificación adicional
        showNotification('¡Mensaje enviado exitosamente!', 'success');
    }
}

// ===========================================
// JUEGO: iPhone Jump con Teachable Machine
// ===========================================

// Variables del juego
let model = null;
let webcam = null;
let labelContainer = null;
let maxPredictions = 0;
let gameRunning = false;
let gameLoop = null;
let animationFrame = null;

// Variables del canvas del juego
let canvas = null;
let ctx = null;
let iphone = null;
let obstacles = [];
let score = 0;
let highScore = 0;
let gameSpeed = 2;
let gravity = 0.5; // Reducida para salto más prolongado
let jumpPower = -20; // Aumentado para salto más alto
let isJumping = false;
let velocity = 0;
let currentGesture = 'sin_mano';

// URL del modelo de Teachable Machine
const MODEL_URL = 'https://teachablemachine.withgoogle.com/models/gbUgRqY3l';

// Clases del modelo (se obtendrán dinámicamente del modelo)
let CLASS_NAMES = [];

// Inicializar el juego cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    const startGameBtn = document.getElementById('startGameBtn');
    const stopGameBtn = document.getElementById('stopGameBtn');
    
    // Asegurar que el botón de inicio esté visible
    if (startGameBtn) {
        startGameBtn.classList.remove('btn-hidden');
        startGameBtn.disabled = false;
        startGameBtn.addEventListener('click', function() {
            console.log('Botón de inicio clickeado');
            initGame();
        });
    }
    
    if (stopGameBtn) {
        stopGameBtn.classList.add('btn-hidden');
        stopGameBtn.addEventListener('click', stopGame);
    }
    
    // Cargar mejor puntuación guardada
    loadHighScore();
    
    // Dibujar mensaje inicial en el canvas
    setTimeout(() => {
        const canvas = document.getElementById('gameCanvas');
        if (canvas) {
            canvas.width = 800;
            canvas.height = 400;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // Dibujar fondo
                const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                gradient.addColorStop(0, '#87CEEB');
                gradient.addColorStop(1, '#E0F6FF');
                ctx.fillStyle = gradient;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                // Dibujar mensaje
                ctx.fillStyle = '#2C3E50';
                ctx.font = 'bold 32px Poppins, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('Presiona "Iniciar Juego"', canvas.width / 2, canvas.height / 2 - 30);
                
                ctx.font = '20px Poppins, sans-serif';
                ctx.fillStyle = '#6C757D';
                ctx.fillText('para comenzar', canvas.width / 2, canvas.height / 2 + 20);
            }
        }
    }, 100);
});

// Función para inicializar el juego
async function initGame() {
    const startBtn = document.getElementById('startGameBtn');
    const stopBtn = document.getElementById('stopGameBtn');
    
    // Deshabilitar botón mientras carga
    if (startBtn) {
        startBtn.disabled = true;
        startBtn.innerHTML = '⏳ Cargando...';
    }
    
    try {
        // Mostrar mensaje de carga
        updateGestureStatus('Cargando modelo de IA...', 'loading');
        
        // Inicializar canvas
        canvas = document.getElementById('gameCanvas');
        if (!canvas) {
            throw new Error('Canvas no encontrado');
        }
        
        ctx = canvas.getContext('2d');
        canvas.width = 800;
        canvas.height = 400;
        
        // Dibujar mensaje inicial en el canvas
        drawInitialMessage();
        
        // Verificar que las librerías estén cargadas
        if (typeof tmImage === 'undefined') {
            throw new Error('Biblioteca de Teachable Machine no está cargada. Recarga la página.');
        }
        
        // Cargar modelo de Teachable Machine
        updateGestureStatus('Descargando modelo de IA...', 'loading');
        model = await tmImage.load(MODEL_URL + '/model.json', MODEL_URL + '/metadata.json');
        maxPredictions = model.getTotalClasses();
        
        // Obtener nombres de clases del modelo
        try {
            if (model && typeof model.getClassLabels === 'function') {
                CLASS_NAMES = model.getClassLabels();
            } else if (model && model.modelMetadata && model.modelMetadata.labels) {
                CLASS_NAMES = model.modelMetadata.labels;
            } else {
                // Fallback: usar nombres por defecto
                CLASS_NAMES = ['Mano Abierta', 'Mano Cerrada', 'Sin Mano'];
            }
            console.log('Nombres de clases del modelo:', CLASS_NAMES);
        } catch (e) {
            console.warn('No se pudieron obtener los nombres de clases:', e);
            CLASS_NAMES = ['Mano Abierta', 'Mano Cerrada', 'Sin Mano'];
        }
        
        console.log('Modelo cargado correctamente. Clases:', maxPredictions);
        
        // Inicializar webcam
        updateGestureStatus('Solicitando acceso a la cámara...', 'loading');
        await initWebcam();
        
        // Inicializar juego
        initGameObjects();
        
        // Iniciar loop de predicción
        loop();
        
        // Iniciar juego
        startGame();
        
        // Actualizar UI
        if (startBtn) {
            startBtn.classList.add('btn-hidden');
        }
        if (stopBtn) {
            stopBtn.classList.remove('btn-hidden');
        }
        
        updateGestureStatus('Juego iniciado. Muestra tu mano a la cámara!', 'ready');
        
    } catch (error) {
        console.error('Error al inicializar el juego:', error);
        updateGestureStatus('Error: ' + error.message + '. Asegúrate de permitir el acceso a la cámara.', 'error');
        showNotification('Error al cargar el juego: ' + error.message, 'error');
        
        // Restaurar botón de inicio
        if (startBtn) {
            startBtn.disabled = false;
            startBtn.innerHTML = '🎮 Iniciar Juego';
            startBtn.classList.remove('btn-hidden');
        }
        if (stopBtn) {
            stopBtn.classList.add('btn-hidden');
        }
    }
}

// Función para dibujar mensaje inicial en el canvas
function drawInitialMessage() {
    if (!ctx || !canvas) return;
    
    // Limpiar canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Dibujar fondo
    drawBackground();
    
    // Dibujar mensaje
    ctx.fillStyle = '#2C3E50';
    ctx.font = 'bold 32px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Presiona "Iniciar Juego"', canvas.width / 2, canvas.height / 2 - 30);
    
    ctx.font = '20px Poppins, sans-serif';
    ctx.fillStyle = '#6C757D';
    ctx.fillText('para comenzar', canvas.width / 2, canvas.height / 2 + 20);
}

// Función para inicializar la webcam
async function initWebcam() {
    if (typeof tmImage === 'undefined') {
        throw new Error('Biblioteca tmImage no está disponible');
    }
    
    // Inicializar webcam con tmImage
    webcam = new tmImage.Webcam(200, 200, true); // width, height, flip
    await webcam.setup(); // solicitar acceso a la webcam
    await webcam.play();
    
    // Mostrar el canvas de la webcam en lugar del elemento video
    const webcamElement = document.getElementById('webcam');
    const cameraContainer = document.querySelector('.camera-container');
    
    if (webcam && webcam.canvas && cameraContainer) {
        // Crear un contenedor para el canvas de la webcam si no existe
        let webcamCanvasContainer = document.getElementById('webcamCanvasContainer');
        if (!webcamCanvasContainer) {
            webcamCanvasContainer = document.createElement('div');
            webcamCanvasContainer.id = 'webcamCanvasContainer';
            webcamCanvasContainer.className = 'webcam-preview';
            
            // Insertar antes del canvas del juego
            if (webcamElement && webcamElement.parentNode) {
                webcamElement.parentNode.insertBefore(webcamCanvasContainer, webcamElement);
            } else if (cameraContainer) {
                cameraContainer.insertBefore(webcamCanvasContainer, cameraContainer.firstChild);
            }
        }
        
        // Agregar el canvas de la webcam al contenedor
        webcamCanvasContainer.innerHTML = '';
        webcam.canvas.id = 'webcamCanvas';
        webcam.canvas.style.width = '200px';
        webcam.canvas.style.height = '200px';
        webcam.canvas.style.borderRadius = 'var(--border-radius)';
        webcam.canvas.style.border = '2px solid var(--primary-blue)';
        webcam.canvas.style.boxShadow = 'var(--box-shadow)';
        webcamCanvasContainer.appendChild(webcam.canvas);
        
        // Ocultar el elemento video si existe
        if (webcamElement) {
            webcamElement.classList.add('webcam-hidden');
        }
    }
}

// Función para inicializar objetos del juego
function initGameObjects() {
    // iPhone
    iphone = {
        x: 100,
        y: canvas.height - 100,
        width: 60,
        height: 100,
        groundY: canvas.height - 100,
        color: '#1d1d1f'
    };
    
    // Obstáculos
    obstacles = [];
    score = 0;
    gameSpeed = 2;
    velocity = 0;
    isJumping = false;
    gameRunning = true;
    
    // Crear primer obstáculo
    createObstacle();
}

// Función para crear un obstáculo
function createObstacle() {
    obstacles.push({
        x: canvas.width,
        y: canvas.height - 80,
        width: 40,
        height: 35, // Reducida de 60 a 35 para hacerlos más cortos
        color: '#ff3b30'
    });
}

// Función principal del loop de predicción
async function loop() {
    if (webcam && model && gameRunning) {
        webcam.update(); // actualizar el frame de la webcam
        
        // Hacer predicción
        const prediction = await model.predict(webcam.canvas);
        
        // Encontrar la clase con mayor probabilidad
        let maxProbability = 0;
        let predictedClass = 'Sin Mano';
        
        for (let i = 0; i < maxPredictions; i++) {
            const probability = prediction[i].probability;
            if (probability > maxProbability) {
                maxProbability = probability;
                predictedClass = CLASS_NAMES[i] || prediction[i].className;
            }
        }
        
        // Actualizar gesto actual
        if (maxProbability > 0.6) { // Umbral de confianza (reducido para mayor sensibilidad)
            currentGesture = predictedClass.toLowerCase();
            const gestureLower = currentGesture;
            
            // Aplicar acciones según el gesto (búsqueda flexible)
            const isOpenHand = gestureLower.includes('abiert') || 
                              gestureLower.includes('open') || 
                              gestureLower.includes('palm');
            
            const isClosedHand = gestureLower.includes('cerrad') || 
                                gestureLower.includes('close') || 
                                gestureLower.includes('fist') || 
                                gestureLower.includes('puño');
            
            // Clase "sin mano" desactivada - no interfiere con el juego
            // const isNoHand = gestureLower.includes('sin') || 
            //                 gestureLower.includes('nada') || 
            //                 gestureLower.includes('none') || 
            //                 gestureLower.includes('nothing');
            
            if (isOpenHand) {
                // Mano abierta: avanzar (reanudar juego si está pausado)
                if (!gameRunning) {
                    gameRunning = true;
                    startGame();
                }
            } else if (isClosedHand) {
                // Mano cerrada: saltar
                jump();
            }
            // Sin mano: ya no pausa el juego (desactivado)
            
            updateGestureStatus(`Gesto: ${predictedClass} (${Math.round(maxProbability * 100)}%)`, 'detected');
        } else {
            updateGestureStatus('Gesto no reconocido. Acerca tu mano a la cámara.', 'waiting');
        }
    }
    
    animationFrame = requestAnimationFrame(loop);
}

// Función para saltar
function jump() {
    if (!isJumping && iphone.y >= iphone.groundY - 5) {
        velocity = jumpPower;
        isJumping = true;
    }
}

// Función para iniciar el juego
function startGame() {
    if (gameLoop) {
        cancelAnimationFrame(gameLoop);
    }
    
    gameLoop = requestAnimationFrame(gameUpdate);
}

// Función de actualización del juego
function gameUpdate() {
    if (!gameRunning || !ctx || !canvas) {
        return;
    }
    
    // Limpiar canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Dibujar fondo
    drawBackground();
    
    // Actualizar física del iPhone
    updateiPhone();
    
    // Actualizar obstáculos
    updateObstacles();
    
    // Dibujar iPhone
    drawiPhone();
    
    // Dibujar obstáculos
    drawObstacles();
    
    // Verificar colisiones
    checkCollisions();
    
    // Actualizar puntuación
    updateScore();
    
    // Continuar loop
    gameLoop = requestAnimationFrame(gameUpdate);
}

// Función para dibujar el fondo
function drawBackground() {
    // Cielo
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Suelo
    ctx.fillStyle = '#4a5568';
    ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
    
    // Líneas del suelo
    ctx.strokeStyle = '#718096';
    ctx.lineWidth = 2;
    for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, canvas.height - 40);
        ctx.lineTo(i + 20, canvas.height - 40);
        ctx.stroke();
    }
}

// Función para actualizar física del iPhone
function updateiPhone() {
    // Aplicar gravedad
    if (iphone.y < iphone.groundY || isJumping) {
        velocity += gravity;
        iphone.y += velocity;
        
        // Limitar al suelo
        if (iphone.y >= iphone.groundY) {
            iphone.y = iphone.groundY;
            velocity = 0;
            isJumping = false;
        }
    }
}

// Función para dibujar el iPhone
function drawiPhone() {
    // Cuerpo del iPhone (rectángulo redondeado)
    ctx.fillStyle = iphone.color;
    ctx.beginPath();
    ctx.roundRect(iphone.x, iphone.y - iphone.height, iphone.width, iphone.height, 10);
    ctx.fill();
    
    // Pantalla del iPhone
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.roundRect(iphone.x + 5, iphone.y - iphone.height + 10, iphone.width - 10, iphone.height - 30, 5);
    ctx.fill();
    
    // Botón home (círculo)
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(iphone.x + iphone.width / 2, iphone.y - 15, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Emoji de iPhone (alternativa visual)
    ctx.font = '40px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('📱', iphone.x + iphone.width / 2, iphone.y - iphone.height / 2 + 15);
}

// Función para actualizar obstáculos
function updateObstacles() {
    // Mover obstáculos
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= gameSpeed;
        
        // Eliminar obstáculos que salen de pantalla
        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
            score += 10;
            gameSpeed += 0.1; // Aumentar velocidad
        }
    }
    
    // Crear nuevo obstáculo
    if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < canvas.width - 300) {
        createObstacle();
    }
}

// Función para dibujar obstáculos
function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = obstacle.color;
        ctx.fillRect(obstacle.x, obstacle.y - obstacle.height, obstacle.width, obstacle.height);
        
        // Detalles del obstáculo
        ctx.strokeStyle = '#cc0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(obstacle.x, obstacle.y - obstacle.height, obstacle.width, obstacle.height);
    });
}

// Función para verificar colisiones
function checkCollisions() {
    obstacles.forEach(obstacle => {
        if (
            iphone.x < obstacle.x + obstacle.width &&
            iphone.x + iphone.width > obstacle.x &&
            iphone.y - iphone.height < obstacle.y &&
            iphone.y > obstacle.y - obstacle.height
        ) {
            // Colisión detectada
            gameOver();
        }
    });
}

// Función para actualizar puntuación
function updateScore() {
    document.getElementById('score').textContent = score;
    if (score > highScore) {
        highScore = score;
        document.getElementById('highScore').textContent = highScore;
        saveHighScore();
    }
}

// Función de game over
function gameOver() {
    gameRunning = false;
    updateGestureStatus('¡Game Over! Presiona "Iniciar Juego" para jugar de nuevo.', 'gameover');
    showNotification(`¡Game Over! Puntuación: ${score}`, 'error');
    
    // Resetear juego
    initGameObjects();
}

// Función para detener el juego
function stopGame() {
    gameRunning = false;
    
    if (gameLoop) {
        cancelAnimationFrame(gameLoop);
        gameLoop = null;
    }
    
    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }
    
    if (webcam) {
        try {
            webcam.stop();
        } catch (e) {
            console.warn('Error al detener webcam:', e);
        }
        webcam = null;
    }
    
    // Limpiar el canvas de la webcam
    const webcamCanvasContainer = document.getElementById('webcamCanvasContainer');
    if (webcamCanvasContainer) {
        webcamCanvasContainer.remove();
    }
    
    // Limpiar canvas y dibujar mensaje
    if (ctx && canvas) {
        drawInitialMessage();
    }
    
    // Actualizar UI
    const startBtn = document.getElementById('startGameBtn');
    const stopBtn = document.getElementById('stopGameBtn');
    
    if (startBtn) {
        startBtn.classList.remove('btn-hidden');
        startBtn.disabled = false;
        startBtn.innerHTML = '🎮 Iniciar Juego';
    }
    
    if (stopBtn) {
        stopBtn.classList.add('btn-hidden');
    }
    
    updateGestureStatus('Juego detenido. Presiona "Iniciar Juego" para jugar de nuevo.', 'stopped');
}

// Función para actualizar el estado del gesto
function updateGestureStatus(message, status) {
    const statusElement = document.getElementById('gestureStatus');
    if (statusElement) {
        statusElement.innerHTML = `<p>${message}</p>`;
        statusElement.className = `gesture-status ${status}`;
    }
}

// Función para guardar mejor puntuación
function saveHighScore() {
    localStorage.setItem('iphoneJumpHighScore', highScore.toString());
}

// Función para cargar mejor puntuación
function loadHighScore() {
    const saved = localStorage.getItem('iphoneJumpHighScore');
    if (saved) {
        highScore = parseInt(saved);
        document.getElementById('highScore').textContent = highScore;
    }
}

// Polyfill para roundRect (para navegadores que no lo soportan)
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
        this.beginPath();
        this.moveTo(x + radius, y);
        this.lineTo(x + width - radius, y);
        this.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.lineTo(x + width, y + height - radius);
        this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.lineTo(x + radius, y + height);
        this.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.lineTo(x, y + radius);
        this.quadraticCurveTo(x, y, x + radius, y);
        this.closePath();
    };
}
