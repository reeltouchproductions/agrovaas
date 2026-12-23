import { createHydroponic3DScene } from './scene3d.js?v=0.03g';
import { createFallbackIsometricScene } from './fallback2d.js?v=0.03g';

// Always reset scroll position to the very top on page refresh/reload
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
window.addEventListener('beforeunload', () => {
  window.scrollTo(0, 0);
});
window.addEventListener('pageshow', () => {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
});

const TELEMETRY_LABELS = {
  1: 'Stage 01 • Nursery Bay • 25°C / 82% RH • Soilless Plugs',
  2: 'Stage 02 • NFT Channels • pH 6.0 • EC 1.9 mS/cm • 90% Water Saved',
  3: 'Stage 03 • Harvest Line • 0.00 ppm Residue • Optical Grade-A Sort',
  4: 'Stage 04 • Clean-Room Packhouse • 8.5°C • FSSAI & Export Crates',
  5: 'Stage 05 • Cold-Chain Fleet • 6°C Reefer • Same-Day Store Dispatch',
};

const REPORT_PREVIEWS = {
  residue: {
    title: 'Multi-Residue Pesticide & Heavy Metal Analysis (NABL)',
    downloadUrl: './reports/Agrovaas_NABL_Residue_Report.html',
    downloadName: 'Agrovaas_NABL_Residue_Report.html',
    html: `
      <p><strong>Facility:</strong> Agrovaas Precision Farming — Polyhouse Unit 01<br/>
      <strong>Sample:</strong> Fresh Greenhouse English Cucumber (Batch #AGV-2612)<br/>
      <strong>Methodology:</strong> QuEChERS Extraction + LC-MS/MS &amp; GC-MS/MS (214 Compounds)</p>
      <table>
        <thead>
          <tr><th>Analyte Group</th><th>LOQ Limit</th><th>Result</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr><td>Organochlorines (DDT, Endosulfan, Aldrin)</td><td>0.01 mg/kg</td><td>Not Detected (0.00)</td><td>PASS</td></tr>
          <tr><td>Organophosphates (Chlorpyrifos, Malathion)</td><td>0.01 mg/kg</td><td>Not Detected (0.00)</td><td>PASS</td></tr>
          <tr><td>Synthetic Pyrethroids (Cypermethrin, Bifenthrin)</td><td>0.01 mg/kg</td><td>Not Detected (0.00)</td><td>PASS</td></tr>
          <tr><td>Neonicotinoids (Imidacloprid, Thiamethoxam)</td><td>0.01 mg/kg</td><td>Not Detected (0.00)</td><td>PASS</td></tr>
          <tr><td>Heavy Metals (Lead, Cadmium, Arsenic)</td><td>0.05 mg/kg</td><td>Below Detectable Limit</td><td>PASS</td></tr>
        </tbody>
      </table>
    `,
  },
  water: {
    title: 'RO Source Water Purity & Microbial Hygiene Audit',
    downloadUrl: './reports/Agrovaas_Water_NPK_Audit.html',
    downloadName: 'Agrovaas_Water_NPK_Audit.html',
    html: `
      <p><strong>Facility:</strong> Agrovaas Closed-Loop RO &amp; UV Dosing Manifold<br/>
      <strong>Batch Reference:</strong> #AGV-WTR-12<br/>
      <strong>Standard:</strong> IS 10500 / GlobalG.A.P. Irrigation Water Hygiene</p>
      <table>
        <thead>
          <tr><th>Parameter</th><th>Target Range</th><th>Measured Value</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr><td>RO Permeate TDS (Pre-Dosing)</td><td>&lt; 30 ppm</td><td>14 ppm</td><td>OPTIMAL</td></tr>
          <tr><td>Nutrient Solution pH</td><td>5.8 – 6.2</td><td>6.02</td><td>OPTIMAL</td></tr>
          <tr><td>Nutrient Electrical Conductivity (EC)</td><td>1.8 – 2.2 mS/cm</td><td>1.94 mS/cm</td><td>OPTIMAL</td></tr>
          <tr><td>E. coli / Thermotolerant Coliforms</td><td>Absent / 100 mL</td><td>Absent</td><td>PASS</td></tr>
          <tr><td>Salmonella spp.</td><td>Absent / 25 g</td><td>Absent</td><td>PASS</td></tr>
        </tbody>
      </table>
    `,
  },
};

async function initApp() {
  const introCurtain = document.getElementById('intro-curtain');
  const introStart = performance.now();

  const canvas = document.getElementById('plant-canvas');
  let sceneController;

  try {
    const THREE = await import('three');
    sceneController = await createHydroponic3DScene(THREE, canvas);
  } catch (err) {
    console.warn('Three.js module unavailable, activating 2.5D isometric fallback:', err);
    try {
      sceneController = createFallbackIsometricScene(canvas);
    } catch (fallbackErr) {
      console.error('Fallback 2D scene also failed:', fallbackErr);
      sceneController = { setScrollProgress() {}, render() {}, resize() {} };
    }
  } finally {
    if (introCurtain) {
      const elapsed = performance.now() - introStart;
      const waitMs = Math.max(0, 800 - elapsed);
      setTimeout(() => {
        requestAnimationFrame(() => {
          introCurtain.classList.add('is-done');
        });
      }, waitMs);
    }
  }

  // DOM References
  const header = document.getElementById('site-header');
  const heroOverlay = document.getElementById('hero-overlay');
  const telemetryPill = document.getElementById('telemetry-pill');
  const telemetryText = document.getElementById('telemetry-text');
  const progressRail = document.getElementById('progress-rail');
  const railFill = document.getElementById('rail-fill');
  const railNodes = Array.from(document.querySelectorAll('.rail-node'));
  const stepChapters = Array.from(document.querySelectorAll('.step-chapter'));
  const cards = Array.from(document.querySelectorAll('.glass-card'));
  const scrollySection = document.getElementById('scrolly-section');

  let currentActiveStage = 0;

  function setStageUI(stageFloat) {
    sceneController.setProgress(stageFloat);

    // Header elevation
    header.classList.toggle('scrolled', window.scrollY > 24);

    // Hero visibility (visible at stage < 0.38)
    const hideHero = stageFloat > 0.38;
    heroOverlay.classList.toggle('is-hidden', hideHero);

    // Determine nearest active step 1..5 when past hero
    const rect = scrollySection.getBoundingClientRect();
    const inScrollyJourney = rect.top <= 40 && rect.bottom >= window.innerHeight * 0.42;
    const activeStep = stageFloat < 0.5 ? 0 : Math.min(5, Math.max(1, Math.round(stageFloat)));

    if (activeStep !== currentActiveStage) {
      currentActiveStage = activeStep;
    }

    // Telemetry pill (never shown on Hero so zero clutter over Hero 3D model)
    if (activeStep >= 1 && inScrollyJourney) {
      telemetryText.textContent = TELEMETRY_LABELS[activeStep];
      telemetryPill.classList.add('visible');
    } else {
      telemetryPill.classList.remove('visible');
    }

    // Side Progress Rail
    progressRail.classList.toggle('visible', stageFloat >= 0.45 && inScrollyJourney);
    const fillPct = stageFloat <= 1 ? 0 : Math.min(100, ((stageFloat - 1) / 4) * 100);
    railFill.style.height = `${fillPct}%`;

    railNodes.forEach((node) => {
      const stepNum = Number(node.dataset.step);
      node.classList.toggle('active', stepNum === activeStep);
      node.classList.toggle('completed', activeStep > stepNum);
    });

    // Glassmorphic Cards focus state
    cards.forEach((card, i) => {
      const stepNum = i + 1;
      card.classList.toggle('is-active', stepNum === activeStep);
    });
  }

  // Compute continuous scroll progress (0..5) across scrolly chapters
  function computeScrollProgress() {
    const vh = window.innerHeight;
    const heroTrigger = document.getElementById('hero-trigger');
    const heroRect = heroTrigger.getBoundingClientRect();

    // Before step 1 starts entering center viewport
    const stepCenters = stepChapters.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height * 0.5;
    });

    const targetY = vh * 0.5;
    const heroCenter = heroRect.top + heroRect.height * 0.5;

    if (stepCenters[0] >= targetY) {
      const span = Math.max(1, stepCenters[0] - heroCenter);
      const t = Math.max(0, Math.min(1, (targetY - heroCenter) / span));
      return t; // 0 .. 1
    }

    for (let i = 0; i < stepCenters.length - 1; i++) {
      if (stepCenters[i + 1] >= targetY) {
        const span = Math.max(1, stepCenters[i + 1] - stepCenters[i]);
        const t = (targetY - stepCenters[i]) / span;
        return i + 1 + t;
      }
    }

    return 5;
  }

  // Use GSAP + ScrollTrigger if loaded, with native scroll listener as seamless backup
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    window.ScrollTrigger.create({
      trigger: '#scrolly-section',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: () => {
        setStageUI(computeScrollProgress());
      },
    });
  }

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setStageUI(computeScrollProgress());
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true }
  );

  // Initial state
  setStageUI(computeScrollProgress());

  // =========================================================================
  // Navigation & Step Jump Controls
  // =========================================================================
  function scrollToStep(stepNum) {
    const target = document.getElementById(`step-${stepNum}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  document.getElementById('explore-process-btn')?.addEventListener('click', () => scrollToStep(1));

  if (typeof sceneController.setOnStageSelect === 'function') {
    sceneController.setOnStageSelect((stepNum) => scrollToStep(stepNum));
  }

  railNodes.forEach((node) => {
    node.addEventListener('click', () => scrollToStep(Number(node.dataset.step)));
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => scrollToStep(Number(btn.dataset.goto)));
  });

  // Mobile Menu Drawer
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  mobileMenuBtn?.addEventListener('click', () => {
    const isHidden = mobileDrawer.hasAttribute('hidden');
    if (isHidden) {
      mobileDrawer.removeAttribute('hidden');
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
    } else {
      mobileDrawer.setAttribute('hidden', '');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  mobileDrawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileDrawer.setAttribute('hidden', '');
      mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    });
  });

  // =========================================================================
  // Lab Report Preview Modal
  // =========================================================================
  const modal = document.getElementById('report-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalDownload = document.getElementById('modal-download-link');

  function closeModal() {
    modal.setAttribute('hidden', '');
  }

  document.querySelectorAll('.preview-report-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = REPORT_PREVIEWS[btn.dataset.report];
      if (!data) return;
      modalTitle.textContent = data.title;
      modalBody.innerHTML = data.html;
      modalDownload.href = data.downloadUrl;
      modalDownload.download = data.downloadName;
      modal.removeAttribute('hidden');
    });
  });

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-dismiss-btn')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // =========================================================================
  // Bulk Order Inquiry Form & Quantity Presets
  // =========================================================================
  const qtyInput = document.getElementById('quantity-tons');
  const presetChips = Array.from(document.querySelectorAll('.preset-chip'));
  presetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      qtyInput.value = chip.dataset.qty;
      presetChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  const form = document.getElementById('bulk-order-form');
  const formError = document.getElementById('form-error');
  const formSuccess = document.getElementById('form-success');
  const successSummary = document.getElementById('success-summary');
  const refIdCode = document.getElementById('ref-id-code');

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    formError.setAttribute('hidden', '');

    const business = document.getElementById('business-name').value.trim();
    const qty = Number(qtyInput.value);
    const location = document.getElementById('delivery-location').value.trim();
    const contact = document.getElementById('contact-name').value.trim();
    const phone = document.getElementById('contact-phone').value.trim();
    const email = document.getElementById('contact-email').value.trim();

    if (!business || !qty || qty <= 0 || !location || !contact || !phone || !email.includes('@')) {
      formError.textContent =
        'Please complete all required fields with a valid weekly tonnage and email address.';
      formError.removeAttribute('hidden');
      return;
    }

    const refId = `AGV-RFQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const notes = document.getElementById('packaging-notes')?.value.trim() || 'Standard Grade-A Crates';
    const waText = encodeURIComponent(
      `*Agrovaas Bulk Cucumber Inquiry (${refId})*\n` +
      `Business: ${business}\n` +
      `Required Quantity: ${qty} Tons/Week\n` +
      `Delivery Location: ${location}\n` +
      `Contact: ${contact} (${phone} | ${email})\n` +
      `Notes: ${notes}`
    );
    const waUrl = `https://wa.me/919871766154?text=${waText}`;
    const waLinkEl = document.getElementById('whatsapp-send-link');
    if (waLinkEl) waLinkEl.href = waUrl;

    refIdCode.textContent = refId;
    successSummary.textContent = `Thank you, ${contact} (${business}). Your ${qty} tons/week inquiry for ${location} is ready—click below to send it directly to our WhatsApp desk (+91 98717 66154).`;

    form.setAttribute('hidden', '');
    formSuccess.removeAttribute('hidden');
    window.open(waUrl, '_blank', 'noopener');
  });

  document.getElementById('reset-form-btn')?.addEventListener('click', () => {
    form.reset();
    presetChips.forEach((c) => c.classList.remove('active'));
    formSuccess.setAttribute('hidden', '');
    form.removeAttribute('hidden');
  });
}

initApp();
