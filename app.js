// КПО — Инструмент прогнозирования ресурсов Бизнес-плана
// Все расчёты выводятся из входных объёмов и редактируемых нормативов (FR-2, FR-3)

function $(id){ return document.getElementById(id); }
function num(id){ return parseFloat($(id).value) || 0; }
function fmt(n){ return Math.round(n).toLocaleString('ru-RU'); }

const inputIds = [
  'oilBase','oilPlan','gasBase','gasPlan','condBase','condPlan',
  'kChem','kEnergy','kPpr','kKrsPrs','kDrill','kTransport',
  'kHeadProd','kHeadToir','kHeadSupport','kSalary','kTraining',
  'priceOil','priceGas','priceCond','kCapexReserve','kKzContent'
];

function setupTabs(){
  document.querySelectorAll('.tab-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.tab).classList.add('active');
    });
  });
}

function recalc(){
  const oilPlan = num('oilPlan'), gasPlan = num('gasPlan'), condPlan = num('condPlan');
  const oilBase = num('oilBase');
  const oeBarrels = oilPlan + condPlan; // нефть + конденсат, барр. н.э.
  const oilGrowth = Math.max(0, oilPlan - oilBase);

  // --- Производство ---
  const chem = oeBarrels * num('kChem');
  const energy = oeBarrels * num('kEnergy');
  const ppr = oeBarrels * num('kPpr');
  const krsPrs = oeBarrels * num('kKrsPrs');
  const drilling = oilGrowth * num('kDrill');
  const transport = oeBarrels * num('kTransport');
  const productionTotal = chem + energy + ppr + krsPrs + drilling + transport;

  const prodRows = [
    ['Химия', `${fmt(oeBarrels)} барр. × ${num('kChem')} USD`, chem],
    ['Энергопотребление', `${fmt(oeBarrels)} барр. × ${num('kEnergy')} USD`, energy],
    ['ППР (плановый ремонт)', `${fmt(oeBarrels)} барр. × ${num('kPpr')} USD`, ppr],
    ['КРС/ПРС', `${fmt(oeBarrels)} барр. × ${num('kKrsPrs')} USD`, krsPrs],
    ['Бурение новых скважин', `прирост ${fmt(oilGrowth)} барр. × ${num('kDrill')} USD`, drilling],
    ['Транспорт', `${fmt(oeBarrels)} барр. × ${num('kTransport')} USD`, transport],
    ['Итого «Производство»', '', productionTotal],
  ];
  renderRows('productionTable', prodRows, [0,1,2]);

  // --- Персонал ---
  const headProd = (oeBarrels/100000) * num('kHeadProd');
  const headToir = (oeBarrels/100000) * num('kHeadToir');
  const headSupport = (headProd + headToir) * num('kHeadSupport');
  const headTotal = headProd + headToir + headSupport;
  const fot = headTotal * num('kSalary');
  const training = fot * num('kTraining');
  const hrTotal = fot + training;

  const hrRows = [
    ['Производственный персонал', `${fmt(oeBarrels)} барр. / 100k × ${num('kHeadProd')}`, headProd, headProd*num('kSalary')],
    ['ТОиР', `${fmt(oeBarrels)} барр. / 100k × ${num('kHeadToir')}`, headToir, headToir*num('kSalary')],
    ['Поддерживающие функции', `(произв.+ТОиР) × ${num('kHeadSupport')*100}%`, headSupport, headSupport*num('kSalary')],
    ['Обучение (доп. бюджет)', `ФОТ × ${num('kTraining')*100}%`, 0, training],
    ['Итого «Персонал»', '', headTotal, hrTotal],
  ];
  renderHrRows(hrRows);

  // --- Финансы ---
  const revenue = oilPlan*num('priceOil') + gasPlan*num('priceGas') + condPlan*num('priceCond');
  const opexDepartments = {
    'Производственный департамент': productionTotal,
    'Департамент по персоналу (HR)': hrTotal,
    'Закупки (администрирование)': productionTotal*0.03,
    'Бухгалтерия/Финансы (администрирование)': revenue*0.005,
  };
  const opexTotal = Object.values(opexDepartments).reduce((a,b)=>a+b,0);
  const capex = drilling*1.5; // капитальные вложения, привязанные к бурению/расширению
  const capexReserve = capex*num('kCapexReserve');
  const capexTotal = capex + capexReserve;
  const margin = revenue - opexTotal - capexTotal;

  const financeRows = [
    ['Выручка', `нефть+газ+конденсат × цены`, revenue],
    ['OPEX (сумма по департаментам)', 'см. сводку по департаментам', opexTotal],
    ['CAPEX (бурение/расширение)', `прирост × ${num('kDrill')} × 1.5`, capex],
    ['Резерв CAPEX', `CAPEX × ${num('kCapexReserve')*100}%`, capexReserve],
    ['CAPEX итого', '', capexTotal],
    ['Маржа (Выручка − OPEX − CAPEX)', '', margin],
  ];
  renderRows('financeTable', financeRows, [0,1,2]);

  // --- Реестр ТРУ ---
  const truItems = [
    ['Химические реагенты', 'Товар', 'Производственный департамент', Math.round(oeBarrels/1000), 50, 'Производство'],
    ['Электроэнергия', 'Услуга', 'Производственный департамент', Math.round(oeBarrels/100), 80, 'Производство'],
    ['Работы по ППР', 'Работа', 'Производственный департамент', Math.round(oeBarrels/5000), 150, 'Производство'],
    ['КРС/ПРС скважин', 'Работа', 'Производственный департамент', Math.round(oeBarrels/8000), 200, 'Производство'],
    ['Буровые работы (новые скважины)', 'Работа', 'Производственный департамент', Math.round(oilGrowth/20000), 5000, 'CAPEX'],
    ['Транспортные услуги', 'Услуга', 'Производственный департамент', Math.round(oeBarrels/2000), 60, 'Производство'],
    ['Обучение персонала', 'Услуга', 'HR', Math.round(headTotal), Math.round(training/Math.max(headTotal,1)), 'Персонал'],
    ['Подбор и адаптация персонала', 'Услуга', 'HR', Math.round(headTotal*0.1), 1200, 'Персонал'],
    ['Аудиторские услуги', 'Услуга', 'Бухгалтерия/Финансы', 1, Math.round(revenue*0.001), 'Финансы'],
  ];
  renderTru(truItems);

  // --- Дашборд ---
  renderDashboard({revenue, opexTotal, capexTotal, margin, headTotal, productionTotal, hrTotal});
  renderSummary(opexDepartments);
}

function renderRows(tableId, rows, formulaCols){
  const tbody = $(tableId).querySelector('tbody');
  tbody.innerHTML = '';
  rows.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r[0]}</td><td class="formula">${r[1]}</td><td>${fmt(r[2])}</td>`;
    tbody.appendChild(tr);
  });
}

function renderHrRows(rows){
  const tbody = $('hrTable').querySelector('tbody');
  tbody.innerHTML = '';
  rows.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r[0]}</td><td class="formula">${r[1]}</td><td>${fmt(r[2])}</td><td>${fmt(r[3])}</td>`;
    tbody.appendChild(tr);
  });
}

function renderTru(items){
  const tbody = $('truTable').querySelector('tbody');
  tbody.innerHTML = '';
  items.forEach(it=>{
    const [name, type, dept, qty, price, category] = it;
    const sum = qty*price;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${name}</td><td>${type}</td><td>${dept}</td><td>${fmt(qty)}</td><td>${fmt(price)}</td><td>${fmt(sum)}</td><td>${category}</td>`;
    tbody.appendChild(tr);
  });
}

function renderDashboard(d){
  const cards = $('dashboardCards');
  const kz = num('kKzContent')*100;
  cards.innerHTML = `
    <div class="card"><div class="label">Выручка, USD</div><div class="value">${fmt(d.revenue)}</div></div>
    <div class="card"><div class="label">OPEX, USD</div><div class="value">${fmt(d.opexTotal)}</div></div>
    <div class="card"><div class="label">CAPEX (вкл. резерв), USD</div><div class="value">${fmt(d.capexTotal)}</div></div>
    <div class="card"><div class="label">Маржа, USD</div><div class="value">${fmt(d.margin)}</div></div>
    <div class="card"><div class="label">Численность, чел.</div><div class="value">${fmt(d.headTotal)}</div></div>
    <div class="card"><div class="label">Доля казахст. содержания (цель)</div><div class="value">${kz.toFixed(0)}%</div></div>
  `;
}

function renderSummary(deps){
  const tbody = $('summaryTable').querySelector('tbody');
  tbody.innerHTML = '';
  Object.entries(deps).forEach(([dept, val])=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${dept}</td><td>${fmt(val)}</td>`;
    tbody.appendChild(tr);
  });
}

function attachListeners(){
  inputIds.forEach(id=>{
    const el = $(id);
    if(el) el.addEventListener('input', recalc);
  });
}

setupTabs();
attachListeners();
recalc();
