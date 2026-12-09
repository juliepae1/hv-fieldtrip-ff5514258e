const array = (value) => Array.isArray(value);

export function validateCountryData(data) {
  const errors = [];
  const warnings = [];
  const serviceIds = new Set();
  const cardIds = new Set();

  for (const [index, service] of (data.services?.services ?? []).entries()) {
    const path = `services[${index}]`;
    if (!service.service_id) errors.push(`${path}: missing service_id`);
    else if (serviceIds.has(service.service_id)) errors.push(`${path}: duplicate service_id ${service.service_id}`);
    else serviceIds.add(service.service_id);
    for (const field of ['name', 'official_url', 'access_conditions', 'verification']) {
      if (!(field in service)) errors.push(`${path}: missing ${field}`);
    }
  }

  for (const [index, card] of (data.showCards?.cards ?? []).entries()) {
    const path = `showCards.cards[${index}]`;
    if (!card.card_id) errors.push(`${path}: missing card_id`);
    else if (cardIds.has(card.card_id)) errors.push(`${path}: duplicate card_id ${card.card_id}`);
    else cardIds.add(card.card_id);
  }

  for (const [index, menu] of (data.menus?.menus ?? []).entries()) {
    const path = `menus[${index}]`;
    for (const id of menu.service_ids ?? []) {
      if (!serviceIds.has(id)) errors.push(`${path}: unknown service_id ${id}`);
    }
    for (const id of menu.show_card_ids ?? []) {
      if (!cardIds.has(id)) errors.push(`${path}: unknown show_card_id ${id}`);
    }
  }

  const missingOriginals = data.services?.inventory_status?.missing_batch001_records;
  if (missingOriginals && missingOriginals !== 'PENDING_ROMI_RECOVERY') {
    warnings.push(`Original service data remains unverified: ${missingOriginals}`);
  } else if (missingOriginals === 'PENDING_ROMI_RECOVERY') {
    warnings.push('Original BATCH001 service data remains pending recovery.');
  }
  if (data.services?.inventory_status?.expected_full_batch001_records > serviceIds.size) {
    warnings.push(`Service inventory is partial (${serviceIds.size}/${data.services.inventory_status.expected_full_batch001_records}).`);
  }

  if (!array(data.services?.services) || !array(data.menus?.menus) || !array(data.showCards?.cards)) {
    errors.push('Required country data collections are missing or are not arrays.');
  }

  return { valid: errors.length === 0, errors, warnings };
}
