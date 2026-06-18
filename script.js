document.addEventListener('DOMContentLoaded', function(){
  // subtle button hover effect
  const ctas = document.querySelectorAll('.btn.cta');
  ctas.forEach(btn => {
    btn.addEventListener('mouseenter', ()=> btn.style.transform = 'translateY(-3px)');
    btn.addEventListener('mouseleave', ()=> btn.style.transform = 'translateY(0)');
  });

  // --- Llaves y elementos ---
  const LOGIN_KEY = 'techneon_logged_in';
  const USER_EMAIL_KEY = 'techneon_user_email';
  const SUB_KEY = 'modcore_subscription';
  const INTENT_KEY = 'techneon_intent_url';
  const API_BASE_URL = 'http://localhost:4000';

  const modal = document.getElementById('login-modal');
  const loginForm = document.getElementById('login-form');
  const modalClose = document.querySelector('.modal-close');
  const modalCancel = document.getElementById('modal-cancel');
  const openRegisterBtn = document.getElementById('open-register-btn');
  const registerModal = document.getElementById('register-modal');
  const registerClose = document.getElementById('register-close');

  const headerLoginBtn = document.getElementById('header-login-btn');
  const headerSubBtn = document.getElementById('sub-btn');
  const subBadge = document.getElementById('sub-badge');

  const subModal = document.getElementById('sub-modal');
  const subClose = document.querySelector('.sub-close');
  const subCancel = document.querySelector('.sub-cancel');
  const subPurchaseBtn = document.getElementById('sub-purchase');
  const planCards = document.querySelectorAll('.plan-card');
  const subMsg = document.getElementById('sub-msg');

  let selectedPlan = null;

  // --- Funciones de ayuda para la interfaz ---
  function isLoggedIn(){ return localStorage.getItem(LOGIN_KEY) === '1'; }

  function setSubscriptionUI(){
    try{
      const raw = localStorage.getItem(SUB_KEY);
      const promos = document.querySelectorAll('.promo-label');
      // actualizar la insignia si está presente
      if(subBadge){
        if(!raw){ subBadge.classList.add('hidden'); }
        else { const sub = JSON.parse(raw); subBadge.textContent = sub.plan ? (sub.plan.charAt(0).toUpperCase()+sub.plan.slice(1)) : 'Suscrito'; subBadge.classList.remove('hidden'); }
      }
      // mostrar u ocultar promociones según el estado de la suscripción
      if(!raw){ promos.forEach(p => p.style.display = 'none'); }
      else { promos.forEach(p => p.style.display = 'inline-block'); }
    }catch(e){ if(subBadge) subBadge.classList.add('hidden'); const promos = document.querySelectorAll('.promo-label'); promos.forEach(p => p.style.display = 'none'); }
  }

  function setHeaderUser(){
    const btn = headerLoginBtn;
    const email = localStorage.getItem(USER_EMAIL_KEY);
    if(isLoggedIn() && email){
      btn.textContent = email.split('@')[0];
      btn.classList.remove('primary'); btn.classList.add('outline'); btn.setAttribute('data-logout','1');
    } else {
      btn.textContent = 'Iniciar Sesión'; btn.classList.add('primary'); btn.classList.remove('outline'); btn.removeAttribute('data-logout');
    }
    setSubscriptionUI();
  }

  function actualizarInterfazUsuario() {
    const usuarioActual = JSON.parse(localStorage.getItem('usuarioActual') || '{}');
    const headerLoginBtn = document.getElementById('header-login-btn');
    
    if (usuarioActual.correo) {
      headerLoginBtn.style.display = 'inline-block';
      headerLoginBtn.textContent = usuarioActual.correo.split('@')[0];
      headerLoginBtn.classList.remove('primary');
      headerLoginBtn.classList.add('outline');
      headerLoginBtn.setAttribute('data-logout', '1');
    }
  }


  function openModal(){ if(modal) { modal.classList.remove('hidden'); document.body.classList.add('no-scroll'); } }
  function closeModal(){ if(modal) { modal.classList.add('hidden'); document.body.classList.remove('no-scroll'); } }
  function openRegisterModal(){ if(registerModal) { registerModal.classList.remove('hidden'); document.body.classList.add('no-scroll'); } }
  function closeRegisterModal(){ if(registerModal) { registerModal.classList.add('hidden'); document.body.classList.remove('no-scroll'); } }
  function openSubModal(){ if(!subModal) return; subModal.classList.remove('hidden'); document.body.classList.add('no-scroll');
    const raw = localStorage.getItem(SUB_KEY);
    if(raw){ const sub = JSON.parse(raw); planCards.forEach(pc=>pc.classList.toggle('selected', pc.getAttribute('data-plan')===sub.plan)); selectedPlan = sub.plan; subPurchaseBtn.textContent = 'Cancelar suscripción'; subMsg.textContent = 'Actualmente suscrito: ' + (sub.plan||''); }
    else { planCards.forEach(pc=>pc.classList.remove('selected')); selectedPlan = null; subPurchaseBtn.textContent = 'Pagar suscripción'; subMsg.textContent = ''; }
  }
  function closeSubModal(){ if(!subModal) return; subModal.classList.add('hidden'); document.body.classList.remove('no-scroll'); }

  function openUrlInSameTab(url){ window.location.href = url; }

  // --- Interceptión de clics: add-to-cart y data-action ---
  document.body.addEventListener('click', function(e){
    // maneja primero los botones de agregar al carrito
    const addBtn = e.target.closest('[data-add-sku]');
    if(addBtn){
      e.preventDefault();
      const sku = addBtn.getAttribute('data-add-sku');
      if(!isLoggedIn()){ sessionStorage.setItem('techneon_add_intent', sku); openModal(); return; }
      const ev = new CustomEvent('modcore:add-to-cart', { detail: { sku, qty: 1 } });
      window.dispatchEvent(ev);
      return;
    }

    const btn = e.target.closest('[data-action]');
    if(!btn) return;
    const action = btn.getAttribute('data-action');
    const url = btn.getAttribute('data-url');
    if(!action) return;

    // allow category-card 'products' buttons to work if they include a category in their data-url
    if(action === 'products'){
      e.preventDefault();
      try{ if(url){ const u = new URL(url, window.location.href); const cat = u.searchParams.get('category'); if(cat){ openUrlInSameTab(url); return; } } }catch(err){}
      return; // keep other 'products' CTAs inert
    }

    e.preventDefault();
    if(isLoggedIn()){
      if(url) openUrlInSameTab(url); else Swal.fire({
        title: "Acción: " + action,
        icon: "info",
        confirmButtonColor: "#00cfff"
      });
    } else {
      if(url) sessionStorage.setItem(INTENT_KEY, url);
      openModal();
    }
  });

  // --- Subscription header button ---
  if(headerSubBtn){ headerSubBtn.addEventListener('click', function(){ if(!isLoggedIn()){ sessionStorage.setItem('techneon_sub_intent','1'); openModal(); return; } openSubModal(); }); }

  // plan selection
  planCards.forEach(pc=>{ pc.addEventListener('click', function(){ planCards.forEach(p=>p.classList.remove('selected')); this.classList.add('selected'); selectedPlan = this.getAttribute('data-plan'); subMsg.textContent = ''; }); });

  if(subClose) subClose.addEventListener('click', closeSubModal);
  if(subCancel) subCancel.addEventListener('click', closeSubModal);

  if(subPurchaseBtn){
    subPurchaseBtn.addEventListener('click', function(){
      const existing = localStorage.getItem(SUB_KEY);
      if(existing){ 
        Swal.fire({
          title: "¿Cancelar suscripción?",
          text: "Perderás todos los beneficios de tu plan.",
          icon: "question",
          showCancelButton: true,
          confirmButtonColor: "#00cfff",
          cancelButtonColor: "#d33",
          confirmButtonText: "Sí, cancelar",
          cancelButtonText: "No, mantenerla",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        }).then((result) => {
          if (result.isConfirmed) {
            localStorage.removeItem(SUB_KEY); 
            setSubscriptionUI(); 
            closeSubModal();
            Swal.fire({
              title: "Suscripción cancelada",
              icon: "success",
              confirmButtonColor: "#00cfff",
              showClass: {
                popup: 'animate__animated animate__fadeInDown'
              },
              hideClass: {
                popup: 'animate__animated animate__fadeOutUp'
              }
            });
          }
        });
        return;
      }
      if(!selectedPlan){ subMsg.textContent = 'Selecciona un plan primero'; return; }
      if(!isLoggedIn()){ sessionStorage.setItem('techneon_sub_intent','1'); openModal(); return; }
      const sub = { plan: selectedPlan, purchasedAt: Date.now() };
      localStorage.setItem(SUB_KEY, JSON.stringify(sub));
      setSubscriptionUI();
      subMsg.textContent = '¡Compra exitosa! Gracias por suscribirte.';
      setTimeout(()=> closeSubModal(), 900);
      Swal.fire({
        title: "¡Suscripción adquirida!",
        text: "Plan: " + selectedPlan,
        icon: "success",
        confirmButtonColor: "#00cfff",
        showClass: {
          popup: 'animate__animated animate__fadeInDown'
        },
        hideClass: {
          popup: 'animate__animated animate__fadeOutUp'
        }
      });
    });
  }

  // --- Header login and cart controls ---
  if(headerLoginBtn){ headerLoginBtn.addEventListener('click', function(){ if(this.getAttribute('data-logout')){ 
    Swal.fire({
      title: "¿Cerrar sesión?",
      text: "Tendrás que volver a iniciar sesión.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#00cfff",
      cancelButtonColor: "#d33",
      confirmButtonText: "Sí, cerrar sesión",
      cancelButtonText: "Cancelar",
      showClass: {
        popup: 'animate__animated animate__fadeInDown'
      },
      hideClass: {
        popup: 'animate__animated animate__fadeOutUp'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem(LOGIN_KEY); 
        localStorage.removeItem(USER_EMAIL_KEY); 
        localStorage.removeItem('USER_ROL'); 
        localStorage.removeItem('USER_ID'); 
        localStorage.removeItem('USER_INFO'); 
        setHeaderUser();
        Swal.fire({
          title: "Sesión cerrada",
          text: "Has cerrado sesión correctamente.",
          icon: "success",
          confirmButtonText: "Aceptar",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
      }
    });
  } else { openModal(); } }); }

  // --- Modal controls (login) ---
  if(modalClose) modalClose.addEventListener('click', closeModal);
  if(modalCancel) modalCancel.addEventListener('click', closeModal);
  if(openRegisterBtn){ openRegisterBtn.addEventListener('click', function(){ closeModal(); openRegisterModal(); }); }
  if(registerClose) registerClose.addEventListener('click', closeRegisterModal);

  loginForm.addEventListener('submit', async function(e){
    e.preventDefault();
    const gmail = document.getElementById('login-email').value.trim();
    const contra = document.getElementById('login-pass').value.trim();

    try {
      const res = await fetch(API_BASE_URL + '/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gmail, contra })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errorMsg = errorData.error || `Server error (${res.status})`;
        Swal.fire({
          title: "Error de conexión",
          text: errorMsg || "Credenciales inválidas",
          icon: "error",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
        return;
      }

      const data = await res.json();

      if (data.error) {
        Swal.fire({
          title: "Error",
          text: "Credenciales inválidas",
          icon: "error",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
      } else if (data.usuario && data.usuario.gmail) {
        console.log("✓ Login exitoso - Datos recibidos:", data.usuario);
        console.log("✓ Rol del usuario:", data.usuario.rol);
        
        Swal.fire({
          title: "¡Bienvenido!",
          text: "Inicio de sesión exitoso",
          icon: "success",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
        localStorage.setItem(LOGIN_KEY, '1');
        localStorage.setItem(USER_EMAIL_KEY, data.usuario.gmail);
        localStorage.setItem('USER_ROL', data.usuario.rol);
        localStorage.setItem('USER_ID', data.usuario.id);
        localStorage.setItem('USER_INFO', JSON.stringify(data.usuario));
        closeModal();
        if (data.usuario.rol === 'admin') {
          window.location.href = "admin.html";
        } else {
          Swal.fire({
            title: "Acceso limitado",
            text: "No eres administrador. Redirigiendo al inicio.",
            icon: "info",
            confirmButtonColor: "#00cfff",
            showClass: {
              popup: 'animate__animated animate__fadeInDown'
            },
            hideClass: {
              popup: 'animate__animated animate__fadeOutUp'
            }
          });
          window.location.href = "index.html";
        }
      } else {
        Swal.fire({
          title: "Error desconocido",
          text: "Respuesta del servidor inválida",
          icon: "error",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
      }
    } catch (error) {
      console.error("Login error:", error);
      Swal.fire({
        title: "Error de red",
        text: "El servidor no está disponible. Por favor intenta de nuevo.",
        icon: "error",
        confirmButtonColor: "#00cfff",
        showClass: {
          popup: 'animate__animated animate__fadeInDown'
        },
        hideClass: {
          popup: 'animate__animated animate__fadeOutUp'
        }
      });
    }
  });

  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const correo = document.getElementById("register-email")?.value.trim();
      const password = document.getElementById("register-password")?.value;

      if (!correo || !password) {
        Swal.fire({
          title: "Campos incompletos",
          text: "Por favor completa todos los campos de registro.",
          icon: "warning",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
        return;
      }

      try {
        const response = await fetch(API_BASE_URL + "/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ correo, password })
        });

        const data = await response.json();
        
        if (data.success) {
          // Guardar sesión
          localStorage.setItem(LOGIN_KEY, '1');
          localStorage.setItem(USER_EMAIL_KEY, correo);
          localStorage.setItem('usuarioActual', JSON.stringify({
            correo: correo,
            rol: 'usuario'
          }));

          // Mostrar alerta de bienvenida
          Swal.fire({
            title: "¡Bienvenido!",
            text: "Tu cuenta fue creada correctamente.",
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
            showClass: {
              popup: 'animate__animated animate__fadeInDown'
            },
            hideClass: {
              popup: 'animate__animated animate__fadeOutUp'
            }
          });

          // Cerrar modal de registro
          registerModal.classList.add("hidden");
          document.body.classList.remove('no-scroll');

          // Actualizar interfaz
          actualizarInterfazUsuario();
          setHeaderUser();

          // Limpiar formulario
          registerForm.reset();

          // Redirigir después de 1.5 segundos
          setTimeout(() => {
            window.location.href = "index.html";
          }, 1500);
        } else {
          Swal.fire({
            title: "Error en el registro",
            text: data.message || "Por favor intenta de nuevo",
            icon: "error",
            confirmButtonColor: "#00cfff",
            showClass: {
              popup: 'animate__animated animate__fadeInDown'
            },
            hideClass: {
              popup: 'animate__animated animate__fadeOutUp'
            }
          });
        }
      } catch (error) {
        console.error("Register error:", error);
        Swal.fire({
          title: "Error en el registro",
          text: "Por favor intenta de nuevo",
          icon: "error",
          confirmButtonColor: "#00cfff",
          showClass: {
            popup: 'animate__animated animate__fadeInDown'
          },
          hideClass: {
            popup: 'animate__animated animate__fadeOutUp'
          }
        });
      }
    });
  }

      // first, any URL intent
      const intent = sessionStorage.getItem(INTENT_KEY);
      if(intent){ sessionStorage.removeItem(INTENT_KEY); openUrlInSameTab(intent); }
      else {
        // handle add-to-cart intent
        const addIntent = sessionStorage.getItem('techneon_add_intent');
        if(addIntent){ sessionStorage.removeItem('techneon_add_intent'); const ev = new CustomEvent('modcore:add-to-cart', { detail: { sku: addIntent, qty: 1 } }); window.dispatchEvent(ev); }
        else {
          // subscription intent
          const subIntent = sessionStorage.getItem('techneon_sub_intent');
          if(subIntent){ sessionStorage.removeItem('techneon_sub_intent'); openSubModal(); }
          // Login successful, ready to browse
        }
      }
      setHeaderUser();
    });

  // expose logout for testing
  window.techneon = window.techneon || {};
  window.techneon.logout = function(){ 
    localStorage.removeItem(LOGIN_KEY); 
    Swal.fire({
      title: "Sesión cerrada (simulada)",
      icon: "success",
      confirmButtonColor: "#00cfff",
      showClass: {
        popup: 'animate__animated animate__fadeInDown'
      },
      hideClass: {
        popup: 'animate__animated animate__fadeOutUp'
      }
    });
  };

  // init
  setHeaderUser();
