document.addEventListener('DOMContentLoaded', function () {
  const fieldTypes = ['primitive', 'composite'];
  const inputTypes = [
    'string',
    'textarea',
    'email',
    'password',
    'number',
    'date',
    'time',
    'datetime',
    'select',
    'multi-select',
    'radio',
    'checkbox',
    'file',
    'image',
    'entity',
    'boolean',
    'color',
    'json',
    'tags'
  ];
  const widthOptions = ['full', 'half'];
  const iconPositions = ['start', 'end'];

  const defaultSchema = {
    slug: '',
    resourceName: '',
    displayName: '',
    description: '',
    collection: '',
    position: "",
    fields: [
      {
        slug: '',
        fieldName: '',
        fieldType: '',
        inputType: '',
        inputPreDefinedValues: [],
        description: '',
        helpText: '',
        ui: {
          icon: '',
          iconPosition: '',
          sectionName: '',
          position: "",
          width: '',
          placeholder: '',
          visibleInTable: true
        },
        validation: {
          required: true,
          minLength: "",
          maxLength: "",
          unique: true,
          regex: ''
        }
      }
    ],
    sidebarMenu: {
      menuTitle: '',
      menuLink: '#',
      menuIcon: '',
      subMenu: [
        { itemName: '', url: '/' },
        { itemName: '', url: '/' }
      ]
    }
  };

  const schemaForm = document.getElementById('schemaForm');
  const resourceSlugInput = document.getElementById('resourceSlug');
  const resourceNameInput = document.getElementById('resourceName');
  const displayNameInput = document.getElementById('displayName');
  const resourceDescriptionInput = document.getElementById('resourceDescription');
  const collectionInput = document.getElementById('collectionName');
  const resourcePositionInput = document.getElementById('resourcePosition');
  const menuTitleInput = document.getElementById('menuTitle');
  const menuLinkInput = document.getElementById('menuLink');
  const menuIconInput = document.getElementById('menuIcon');

  const fieldsContainer = document.getElementById('fieldsContainer');
  const submenuContainer = document.getElementById('submenuContainer');
  const addFieldBtn = document.getElementById('addFieldBtn');
  const addSubmenuBtn = document.getElementById('addSubmenuBtn');
  const exportSchemaBtn = document.getElementById('exportSchemaBtn');
  const resetBtn = document.getElementById('resetBtn');
  const jsonTextarea = document.getElementById('schemaJson');
  const jsonInvalidFeedback = document.getElementById('jsonInvalidFeedback');

  let isUpdatingForm = false;
  let isUpdatingJson = false;
  let fieldCounter = 0;
  let submenuCounter = 0;

  schemaForm.addEventListener('submit', function (event) {
    event.preventDefault();
  });

  [
    resourceSlugInput,
    resourceNameInput,
    displayNameInput,
    resourceDescriptionInput,
    collectionInput,
    resourcePositionInput,
    menuTitleInput,
    menuLinkInput,
    menuIconInput
  ].forEach(function (input) {
    if (!input) {
      return;
    }
    input.addEventListener('input', handleFormChange);
    input.addEventListener('change', handleFormChange);
  });

  addFieldBtn.addEventListener('click', function () {
    const newRow = addFieldRow();
    handleFormChange();
    if (newRow) {
      const focusTarget =
        newRow.querySelector('[data-field="slug"]') ||
        newRow.querySelector('[data-field="fieldName"]');
      if (focusTarget && !isUpdatingForm) {
        focusTarget.focus();
      }
    }
  });

  addSubmenuBtn.addEventListener('click', function () {
    addSubmenuItem();
    handleFormChange();
  });

  resetBtn.addEventListener('click', function () {
    renderForm(defaultSchema);
    writeJson(defaultSchema);
  });

  exportSchemaBtn.addEventListener('click', function () {
    const schema = collectSchemaFromForm();
    const blob = new Blob([JSON.stringify(schema, null, 2)], {
      type: 'application/json'
    });
    const downloadUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');
    downloadLink.href = downloadUrl;
    downloadLink.download = 'schema.json';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    setTimeout(function () {
      URL.revokeObjectURL(downloadUrl);
    }, 0);
  });

  jsonTextarea.addEventListener('input', function () {
    if (isUpdatingJson) {
      return;
    }
    const rawContent = jsonTextarea.value;
    if (!rawContent.trim()) {
      markJsonInvalid();
      return;
    }

    try {
      const parsed = JSON.parse(rawContent);
      const sanitized = sanitizeSchema(parsed);
      renderForm(sanitized);
      writeJson(sanitized);
    } catch (error) {
      markJsonInvalid();
    }
  });

  renderForm(defaultSchema);
  writeJson(defaultSchema);

  function addFieldRow(field, options) {
    const config = Object.assign({ autoFocus: false }, options || {});
    const fieldData = sanitizeField(field);

    fieldCounter += 1;
    const idPrefix = 'field-' + fieldCounter;
    const requiredId = idPrefix + '-required';
    const uniqueId = idPrefix + '-unique';
    const visibleId = idPrefix + '-visible';

    const fieldTypeOptions = fieldTypes
      .map(function (type) {
        const label = type.charAt(0).toUpperCase() + type.slice(1);
        return '<option value="' + type + '">' + label + '</option>';
      })
      .join('');

    const inputTypeOptions = inputTypes
      .map(function (type) {
        const label = type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' ');
        return '<option value="' + type + '">' + label + '</option>';
      })
      .join('');

    const uiWidthOptions = widthOptions
      .map(function (width) {
        const label = width.charAt(0).toUpperCase() + width.slice(1);
        return '<option value="' + width + '">' + label + '</option>';
      })
      .join('');

    const iconPositionOptions = iconPositions
      .map(function (position) {
        const label = position.charAt(0).toUpperCase() + position.slice(1);
        return '<option value="' + position + '">' + label + '</option>';
      })
      .join('');

    const row = document.createElement('div');
    row.className = 'field-row position-relative';
    row.innerHTML =
      '<div class="row g-3">' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Field Slug</label>' +
      '    <input type="text" class="form-control" data-field="slug" placeholder="e.g. name" />' +
      '  </div>' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Field Label</label>' +
      '    <input type="text" class="form-control" data-field="fieldName" placeholder="Display label" />' +
      '  </div>' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Field Type</label>' +
      '    <select class="form-select" data-field="fieldType">' +
      fieldTypeOptions +
      '    </select>' +
      '  </div>' +
      '</div>' +
      '<div class="row g-3 mt-2">' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Input Type</label>' +
      '    <select class="form-select" data-field="inputTypeSelect">' +
      inputTypeOptions +
      '    </select>' +
      '    <input type="text" class="form-control mt-2 d-none" data-field="inputTypeText" placeholder="Enter input type" />' +
      '  </div>' +
      '  <div class="col-md-8">' +
      '    <label class="form-label">Predefined Values</label>' +
      '    <textarea class="form-control" rows="2" data-field="inputPreDefinedValues" placeholder="One value per line"></textarea>' +
      '    <div class="form-text">Used for select, multi-select, radio, checkbox, file inputs.</div>' +
      '  </div>' +
      '</div>' +
      '<div class="row g-3 mt-2">' +
      '  <div class="col-md-6">' +
      '    <label class="form-label">Description</label>' +
      '    <textarea class="form-control" rows="2" data-field="description" placeholder="Field description"></textarea>' +
      '  </div>' +
      '  <div class="col-md-6">' +
      '    <label class="form-label">Help Text</label>' +
      '    <textarea class="form-control" rows="2" data-field="helpText" placeholder="Helper text shown to users"></textarea>' +
      '  </div>' +
      '</div>' +
      '<hr class="mt-4" />' +
      '<h3 class="h6 text-uppercase text-muted mb-3">UI Options</h3>' +
      '<div class="row g-3">' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Icon</label>' +
      '    <input type="text" class="form-control" data-ui="icon" placeholder="Icon name" />' +
      '  </div>' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Icon Position</label>' +
      '    <select class="form-select" data-ui="iconPosition">' +
      iconPositionOptions +
      '    </select>' +
      '  </div>' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Section</label>' +
      '    <input type="text" class="form-control" data-ui="sectionName" placeholder="Grouping name" />' +
      '  </div>' +
      '</div>' +
      '<div class="row g-3 mt-2">' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">UI Position</label>' +
      '    <input type="number" class="form-control" data-ui="position" min="0" step="1" placeholder="Order in section" />' +
      '  </div>' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Width</label>' +
      '    <select class="form-select" data-ui="width">' +
      uiWidthOptions +
      '    </select>' +
      '  </div>' +
      '  <div class="col-md-4">' +
      '    <label class="form-label">Placeholder</label>' +
      '    <input type="text" class="form-control" data-ui="placeholder" placeholder="Placeholder text" />' +
      '  </div>' +
      '</div>' +
      '<div class="form-check form-switch mt-3">' +
      '  <input class="form-check-input" type="checkbox" id="' +
      visibleId +
      '" data-ui="visibleInTable" />' +
      '  <label class="form-check-label" for="' +
      visibleId +
      '">Visible in table view</label>' +
      '</div>' +
      '<hr class="mt-4" />' +
      '<h3 class="h6 text-uppercase text-muted mb-3">Validation</h3>' +
      '<div class="row g-3">' +
      '  <div class="col-md-3 d-flex align-items-center">' +
      '    <div class="form-check">' +
      '      <input class="form-check-input" type="checkbox" id="' +
      requiredId +
      '" data-validation="required" />' +
      '      <label class="form-check-label" for="' +
      requiredId +
      '">Required</label>' +
      '    </div>' +
      '  </div>' +
      '  <div class="col-md-3">' +
      '    <label class="form-label">Min Length</label>' +
      '    <input type="number" class="form-control" min="0" step="1" data-validation="minLength" placeholder="e.g. 2" />' +
      '  </div>' +
      '  <div class="col-md-3">' +
      '    <label class="form-label">Max Length</label>' +
      '    <input type="number" class="form-control" min="0" step="1" data-validation="maxLength" placeholder="e.g. 100" />' +
      '  </div>' +
      '  <div class="col-md-3">' +
      '    <label class="form-label" for="' +
      uniqueId +
      '">Unique</label>' +
      '    <div class="form-check form-switch">' +
      '      <input class="form-check-input" type="checkbox" id="' +
      uniqueId +
      '" data-validation="uniqueFlag" />' +
      '      <label class="form-check-label" for="' +
      uniqueId +
      '">Enabled</label>' +
      '    </div>' +
      '    <input type="text" class="form-control mt-2 d-none" data-validation="uniqueMessage" placeholder="Custom unique message" />' +
      '    <div class="form-text d-none" data-unique-hint>Leave empty for a default message or provide custom copy.</div>' +
      '  </div>' +
      '</div>' +
      '<div class="row g-3 mt-2">' +
      '  <div class="col-md-6">' +
      '    <label class="form-label">Regex</label>' +
      '    <input type="text" class="form-control" data-validation="regex" placeholder="Validation pattern" />' +
      '  </div>' +
      '</div>' +
      '<button type="button" class="btn btn-outline-danger btn-sm remove-field-btn" title="Remove field" aria-label="Remove field">Remove</button>';

    fieldsContainer.appendChild(row);

    const controls = {
      slug: row.querySelector('[data-field="slug"]'),
      fieldName: row.querySelector('[data-field="fieldName"]'),
      fieldType: row.querySelector('[data-field="fieldType"]'),
      inputTypeSelect: row.querySelector('[data-field="inputTypeSelect"]'),
      inputTypeText: row.querySelector('[data-field="inputTypeText"]'),
      predefined: row.querySelector('[data-field="inputPreDefinedValues"]'),
      description: row.querySelector('[data-field="description"]'),
      helpText: row.querySelector('[data-field="helpText"]')
    };

    controls.slug.value = fieldData.slug || '';
    controls.fieldName.value = fieldData.fieldName || '';
    if (controls.fieldType) {
      controls.fieldType.value =
        fieldTypes.indexOf(fieldData.fieldType) > -1 ? fieldData.fieldType : fieldTypes[0];
    }
    const primitiveInputValue =
      inputTypes.indexOf(fieldData.inputType) > -1 ? fieldData.inputType : inputTypes[0];
    if (controls.inputTypeSelect) {
      controls.inputTypeSelect.value = primitiveInputValue;
    }
    if (controls.inputTypeText) {
      controls.inputTypeText.value = fieldData.inputType || '';
    }
    controls.predefined.value = Array.isArray(fieldData.inputPreDefinedValues)
      ? fieldData.inputPreDefinedValues.join('\n')
      : '';
    controls.description.value = fieldData.description || '';
    controls.helpText.value = fieldData.helpText || '';

    row.dataset.prevPrimitiveInputType =
      controls.inputTypeSelect && controls.inputTypeSelect.value
        ? controls.inputTypeSelect.value
        : primitiveInputValue;
    row.dataset.prevCompositeInputType =
      controls.inputTypeText && controls.inputTypeText.value
        ? controls.inputTypeText.value
        : fieldData.fieldType === 'composite'
        ? fieldData.inputType || ''
        : '';

    function updateInputTypeState() {
      const fieldTypeControl = controls.fieldType;
      const selectControl = controls.inputTypeSelect;
      const textControl = controls.inputTypeText;
      const isComposite = fieldTypeControl && fieldTypeControl.value === 'composite';
      if (isComposite) {
        if (selectControl) {
          row.dataset.prevPrimitiveInputType = selectControl.value;
          selectControl.classList.add('d-none');
        }
        if (textControl) {
          if (!textControl.value) {
            const fallback = row.dataset.prevCompositeInputType;
            textControl.value = fallback !== undefined ? fallback : '';
          }
          textControl.classList.remove('d-none');
        }
      } else {
        if (textControl) {
          const currentCompositeValue = textControl.value.trim();
          if (currentCompositeValue.length > 0) {
            row.dataset.prevCompositeInputType = currentCompositeValue;
          }
          textControl.classList.add('d-none');
        }
        if (selectControl) {
          let restore = row.dataset.prevPrimitiveInputType;
          if (!restore || inputTypes.indexOf(restore) === -1) {
            restore = primitiveInputValue;
          }
          if (inputTypes.indexOf(restore) === -1) {
            restore = inputTypes[0];
          }
          selectControl.value = restore;
          selectControl.classList.remove('d-none');
          row.dataset.prevPrimitiveInputType = restore;
        }
      }
    }

    updateInputTypeState();

    if (controls.fieldType) {
      controls.fieldType.addEventListener('change', function () {
        updateInputTypeState();
      });
    }

    if (controls.inputTypeSelect) {
      controls.inputTypeSelect.addEventListener('change', function () {
        row.dataset.prevPrimitiveInputType = controls.inputTypeSelect.value;
      });
    }

    if (controls.inputTypeText) {
      const updateCompositeCache = function () {
        row.dataset.prevCompositeInputType = controls.inputTypeText.value;
      };
      controls.inputTypeText.addEventListener('input', updateCompositeCache);
      controls.inputTypeText.addEventListener('change', updateCompositeCache);
    }

    const uiControls = row.querySelectorAll('[data-ui]');
    uiControls.forEach(function (input) {
      const key = input.getAttribute('data-ui');
      if (!Object.prototype.hasOwnProperty.call(fieldData.ui, key)) {
        return;
      }
      if (input.type === 'checkbox') {
        input.checked = Boolean(fieldData.ui[key]);
      } else if (input.type === 'number') {
        input.value = fieldData.ui[key] === null || fieldData.ui[key] === undefined ? '' : fieldData.ui[key];
      } else {
        input.value = fieldData.ui[key] || '';
      }
    });

    const requiredInput = row.querySelector('[data-validation="required"]');
    if (requiredInput) {
      requiredInput.checked = Boolean(fieldData.validation.required);
    }
    const minLengthInput = row.querySelector('[data-validation="minLength"]');
    if (minLengthInput) {
      minLengthInput.value =
        fieldData.validation.minLength === null || fieldData.validation.minLength === undefined
          ? ''
          : fieldData.validation.minLength;
    }
    const maxLengthInput = row.querySelector('[data-validation="maxLength"]');
    if (maxLengthInput) {
      maxLengthInput.value =
        fieldData.validation.maxLength === null || fieldData.validation.maxLength === undefined
          ? ''
          : fieldData.validation.maxLength;
    }
    const regexInput = row.querySelector('[data-validation="regex"]');
    if (regexInput) {
      regexInput.value = fieldData.validation.regex || '';
    }

    const uniqueFlag = row.querySelector('[data-validation="uniqueFlag"]');
    const uniqueMessageInput = row.querySelector('[data-validation="uniqueMessage"]');
    const uniqueHint = row.querySelector('[data-unique-hint]');
    const isUniqueEnabled = fieldData.validation.unique !== false;
    if (uniqueFlag) {
      uniqueFlag.checked = isUniqueEnabled;
    }
    if (uniqueMessageInput) {
      uniqueMessageInput.value = typeof fieldData.validation.unique === 'string' ? fieldData.validation.unique : '';
    }

    function toggleUniqueControls() {
      if (!uniqueMessageInput) {
        return;
      }
      if (uniqueFlag && uniqueFlag.checked) {
        uniqueMessageInput.classList.remove('d-none');
        if (uniqueHint) {
          uniqueHint.classList.remove('d-none');
        }
      } else {
        uniqueMessageInput.classList.add('d-none');
        if (uniqueHint) {
          uniqueHint.classList.add('d-none');
        }
      }
    }

    toggleUniqueControls();
    if (uniqueFlag) {
      uniqueFlag.addEventListener('change', function () {
        toggleUniqueControls();
      });
    }

    const inputs = row.querySelectorAll('input, textarea, select');
    inputs.forEach(function (input) {
      if (input.classList.contains('form-check-input')) {
        input.addEventListener('change', handleFormChange);
      } else {
        input.addEventListener('input', handleFormChange);
        input.addEventListener('change', handleFormChange);
      }
    });

    const removeBtn = row.querySelector('.remove-field-btn');
    removeBtn.addEventListener('click', function () {
      row.remove();
      ensureFieldEmptyState();
      handleFormChange();
    });

    ensureFieldEmptyState();

    if (config.autoFocus && !isUpdatingForm && controls.slug) {
      controls.slug.focus();
    }

    return row;
  }

  function addSubmenuItem(item, options) {
    const config = Object.assign({ autoFocus: false }, options || {});
    const submenuItem = sanitizeSubmenuItem(item);

    submenuCounter += 1;
    const itemId = 'submenu-' + submenuCounter;

    const container = document.createElement('div');
    container.className = 'submenu-item position-relative';
    container.innerHTML =
      '<div class="row g-3">' +
      '  <div class="col-md-6">' +
      '    <label class="form-label" for="' +
      itemId +
      '-name">Item Name</label>' +
      '    <input type="text" class="form-control" id="' +
      itemId +
      '-name" data-submenu-field="itemName" placeholder="e.g. All Products" />' +
      '  </div>' +
      '  <div class="col-md-6">' +
      '    <label class="form-label" for="' +
      itemId +
      '-url">URL</label>' +
      '    <input type="text" class="form-control" id="' +
      itemId +
      '-url" data-submenu-field="url" placeholder="/products" />' +
      '  </div>' +
      '</div>' +
      '<button type="button" class="btn btn-outline-danger btn-sm remove-submenu-btn" title="Remove submenu item" aria-label="Remove submenu item">Remove</button>';

    submenuContainer.appendChild(container);

    const nameInput = container.querySelector('[data-submenu-field="itemName"]');
    const urlInput = container.querySelector('[data-submenu-field="url"]');
    nameInput.value = submenuItem.itemName || '';
    urlInput.value = submenuItem.url || '';

    nameInput.addEventListener('input', handleFormChange);
    urlInput.addEventListener('input', handleFormChange);
    nameInput.addEventListener('change', handleFormChange);
    urlInput.addEventListener('change', handleFormChange);

    const removeBtn = container.querySelector('.remove-submenu-btn');
    removeBtn.addEventListener('click', function () {
      container.remove();
      ensureSubmenuEmptyState();
      handleFormChange();
    });

    ensureSubmenuEmptyState();

    if (config.autoFocus && !isUpdatingForm && nameInput) {
      nameInput.focus();
    }

    return container;
  }

  function ensureFieldEmptyState() {
    const hasRows = fieldsContainer.querySelector('.field-row');
    let emptyMessage = fieldsContainer.querySelector('.fields-empty-message');
    if (!hasRows && !emptyMessage) {
      emptyMessage = document.createElement('div');
      emptyMessage.className = 'fields-empty-message text-muted small text-center';
      emptyMessage.innerHTML = 'No fields yet. Click <strong>Add Field</strong> to create one.';
      fieldsContainer.appendChild(emptyMessage);
    } else if (hasRows && emptyMessage) {
      emptyMessage.remove();
    }
  }

  function ensureSubmenuEmptyState() {
    const hasItems = submenuContainer.querySelector('.submenu-item');
    let emptyMessage = submenuContainer.querySelector('.submenu-empty-message');
    if (!hasItems && !emptyMessage) {
      emptyMessage = document.createElement('div');
      emptyMessage.className = 'submenu-empty-message text-muted small text-center';
      emptyMessage.innerHTML = 'No submenu items. Click <strong>Add Submenu Item</strong> to add navigation links.';
      submenuContainer.appendChild(emptyMessage);
    } else if (hasItems && emptyMessage) {
      emptyMessage.remove();
    }
  }

  function handleFormChange() {
    if (isUpdatingForm) {
      return;
    }
    const schema = collectSchemaFromForm();
    writeJson(schema);
  }

  function collectSchemaFromForm() {
    const fields = Array.prototype.slice
      .call(fieldsContainer.querySelectorAll('.field-row'))
      .map(function (row) {
        const fieldSchema = sanitizeField({
          slug: getInputValue(row, '[data-field="slug"]'),
          fieldName: getInputValue(row, '[data-field="fieldName"]'),
          fieldType: getSelectValue(row, '[data-field="fieldType"]', fieldTypes[0]),
          inputType: getInputTypeValue(row),
          inputPreDefinedValues: getPredefinedValues(row),
          description: getInputValue(row, '[data-field="description"]'),
          helpText: getInputValue(row, '[data-field="helpText"]'),
          ui: {
            icon: getInputValue(row, '[data-ui="icon"]'),
            iconPosition: getSelectValue(row, '[data-ui="iconPosition"]', iconPositions[0]),
            sectionName: getInputValue(row, '[data-ui="sectionName"]'),
            position: getNumericValue(row, '[data-ui="position"]'),
            width: getSelectValue(row, '[data-ui="width"]', widthOptions[0]),
            placeholder: getInputValue(row, '[data-ui="placeholder"]'),
            visibleInTable: getCheckboxValue(row, '[data-ui="visibleInTable"]')
          },
          validation: {
            required: getCheckboxValue(row, '[data-validation="required"]'),
            minLength: getNumericValue(row, '[data-validation="minLength"]'),
            maxLength: getNumericValue(row, '[data-validation="maxLength"]'),
            unique: getUniqueValue(row),
            regex: getInputValue(row, '[data-validation="regex"]')
          }
        });
        return fieldSchema;
      });

    const submenuItems = Array.prototype.slice
      .call(submenuContainer.querySelectorAll('.submenu-item'))
      .map(function (item) {
        return sanitizeSubmenuItem({
          itemName: getInputValue(item, '[data-submenu-field="itemName"]'),
          url: getInputValue(item, '[data-submenu-field="url"]')
        });
      });

    return sanitizeSchema({
      slug: (resourceSlugInput.value || '').trim(),
      resourceName: (resourceNameInput.value || '').trim(),
      displayName: (displayNameInput.value || '').trim(),
      description: (resourceDescriptionInput.value || '').trim(),
      collection: (collectionInput.value || '').trim(),
      position: parseOptionalNumber(resourcePositionInput.value),
      fields: fields,
      sidebarMenu: {
        menuTitle: (menuTitleInput.value || '').trim(),
        menuLink: (menuLinkInput.value || '').trim(),
        menuIcon: (menuIconInput.value || '').trim(),
        subMenu: submenuItems
      }
    });
  }

  function writeJson(schema) {
    isUpdatingJson = true;
    const sanitized = sanitizeSchema(schema);
    jsonTextarea.value = JSON.stringify(sanitized, null, 2);
    jsonTextarea.classList.remove('is-invalid');
    jsonInvalidFeedback.classList.add('d-none');
    isUpdatingJson = false;
  }

  function renderForm(schema) {
    isUpdatingForm = true;
    const sanitized = sanitizeSchema(schema);

    resourceSlugInput.value = sanitized.slug || '';
    resourceNameInput.value = sanitized.resourceName || '';
    displayNameInput.value = sanitized.displayName || '';
    resourceDescriptionInput.value = sanitized.description || '';
    collectionInput.value = sanitized.collection || '';
    resourcePositionInput.value =
      sanitized.position === null || sanitized.position === undefined ? '' : sanitized.position;

    fieldsContainer.innerHTML = '';
    fieldCounter = 0;
    sanitized.fields.forEach(function (field) {
      addFieldRow(field);
    });
    ensureFieldEmptyState();

    menuTitleInput.value = sanitized.sidebarMenu.menuTitle || '';
    menuLinkInput.value = sanitized.sidebarMenu.menuLink || '';
    menuIconInput.value = sanitized.sidebarMenu.menuIcon || '';

    submenuContainer.innerHTML = '';
    submenuCounter = 0;
    sanitized.sidebarMenu.subMenu.forEach(function (item) {
      addSubmenuItem(item);
    });
    ensureSubmenuEmptyState();

    isUpdatingForm = false;
  }

  function markJsonInvalid() {
    jsonTextarea.classList.add('is-invalid');
    jsonInvalidFeedback.classList.remove('d-none');
  }

  function getInputValue(container, selector) {
    const input = container.querySelector(selector);
    return input ? input.value.trim() : '';
  }

  function getSelectValue(container, selector, fallback) {
    const select = container.querySelector(selector);
    return select && select.value ? select.value : fallback;
  }

  function getCheckboxValue(container, selector) {
    const checkbox = container.querySelector(selector);
    return checkbox ? checkbox.checked : false;
  }

  function getPredefinedValues(container) {
    const textarea = container.querySelector('[data-field="inputPreDefinedValues"]');
    if (!textarea) {
      return [];
    }
    return textarea.value
      .split('\n')
      .map(function (value) {
        return value.trim();
      })
      .filter(function (value) {
        return value.length > 0;
      });
  }

  function getNumericValue(container, selector) {
    const input = container.querySelector(selector);
    if (!input) {
      return null;
    }
    return parseOptionalNumber(input.value);
  }

  function getInputTypeValue(container) {
    const fieldType = getSelectValue(container, '[data-field="fieldType"]', fieldTypes[0]);
    if (fieldType === 'composite') {
      const textValue = getInputValue(container, '[data-field="inputTypeText"]');
      return textValue;
    }
    return getSelectValue(container, '[data-field="inputTypeSelect"]', inputTypes[0]);
  }

  function getUniqueValue(container) {
    const enabled = getCheckboxValue(container, '[data-validation="uniqueFlag"]');
    if (!enabled) {
      return false;
    }
    const messageInput = container.querySelector('[data-validation="uniqueMessage"]');
    if (!messageInput) {
      return true;
    }
    const message = messageInput.value.trim();
    return message.length > 0 ? message : true;
  }

  function parseOptionalNumber(value) {
    if (value === null || value === undefined) {
      return null;
    }
    const trimmed = String(value).trim();
    if (trimmed.length === 0) {
      return null;
    }
    const numberValue = Number(trimmed);
    return Number.isFinite(numberValue) ? numberValue : null;
  }

  function sanitizeSchema(schema) {
    const sanitized = {
      slug: typeof schema.slug === 'string' ? schema.slug : '',
      resourceName: typeof schema.resourceName === 'string' ? schema.resourceName : '',
      displayName: typeof schema.displayName === 'string' ? schema.displayName : '',
      description: typeof schema.description === 'string' ? schema.description : '',
      collection: typeof schema.collection === 'string' ? schema.collection : '',
      position: parseOptionalNumber(schema.position),
      fields: Array.isArray(schema.fields)
        ? schema.fields
            .filter(function (field) {
              return field && typeof field === 'object';
            })
            .map(sanitizeField)
        : [],
      sidebarMenu: sanitizeSidebarMenu(schema.sidebarMenu)
    };
    return sanitized;
  }

  function sanitizeField(field) {
    const safeField = field && typeof field === 'object' ? field : {};
    const sanitizedFieldType = fieldTypes.indexOf(safeField.fieldType) > -1 ? safeField.fieldType : fieldTypes[0];
    let sanitizedInputType;
    if (sanitizedFieldType === 'composite') {
      sanitizedInputType = typeof safeField.inputType === 'string' ? safeField.inputType.trim() : '';
    } else {
      sanitizedInputType =
        inputTypes.indexOf(safeField.inputType) > -1 ? safeField.inputType : inputTypes[0];
    }
    const sanitized = {
      slug: typeof safeField.slug === 'string' ? safeField.slug : '',
      fieldName: typeof safeField.fieldName === 'string' ? safeField.fieldName : '',
      fieldType: sanitizedFieldType,
      inputType: sanitizedInputType,
      inputPreDefinedValues: Array.isArray(safeField.inputPreDefinedValues)
        ? safeField.inputPreDefinedValues
            .filter(function (value) {
              return typeof value === 'string';
            })
            .map(function (value) {
              return value.trim();
            })
            .filter(function (value) {
              return value.length > 0;
            })
        : [],
      description: typeof safeField.description === 'string' ? safeField.description : '',
      helpText: typeof safeField.helpText === 'string' ? safeField.helpText : '',
      ui: sanitizeFieldUi(safeField.ui),
      validation: sanitizeFieldValidation(safeField.validation)
    };
    return sanitized;
  }

  function sanitizeFieldUi(ui) {
    const safeUi = ui && typeof ui === 'object' ? ui : {};
    return {
      icon: typeof safeUi.icon === 'string' ? safeUi.icon : '',
      iconPosition: iconPositions.indexOf(safeUi.iconPosition) > -1 ? safeUi.iconPosition : iconPositions[0],
      sectionName: typeof safeUi.sectionName === 'string' ? safeUi.sectionName : '',
      position: parseOptionalNumber(safeUi.position),
      width: widthOptions.indexOf(safeUi.width) > -1 ? safeUi.width : widthOptions[0],
      placeholder: typeof safeUi.placeholder === 'string' ? safeUi.placeholder : '',
      visibleInTable: Boolean(safeUi.visibleInTable)
    };
  }

  function sanitizeFieldValidation(validation) {
    const safeValidation = validation && typeof validation === 'object' ? validation : {};
    return {
      required: Boolean(safeValidation.required),
      minLength: parseOptionalNumber(safeValidation.minLength),
      maxLength: parseOptionalNumber(safeValidation.maxLength),
      unique: sanitizeUniqueValue(safeValidation.unique),
      regex: typeof safeValidation.regex === 'string' ? safeValidation.regex : ''
    };
  }

  function sanitizeUniqueValue(value) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        return trimmed;
      }
      return true;
    }
    if (value === true) {
      return true;
    }
    return false;
  }

  function sanitizeSidebarMenu(menu) {
    const safeMenu = menu && typeof menu === 'object' ? menu : {};
    return {
      menuTitle: typeof safeMenu.menuTitle === 'string' ? safeMenu.menuTitle : '',
      menuLink: typeof safeMenu.menuLink === 'string' ? safeMenu.menuLink : '',
      menuIcon: typeof safeMenu.menuIcon === 'string' ? safeMenu.menuIcon : '',
      subMenu: Array.isArray(safeMenu.subMenu)
        ? safeMenu.subMenu
            .filter(function (item) {
              return item && typeof item === 'object';
            })
            .map(sanitizeSubmenuItem)
        : []
    };
  }

  function sanitizeSubmenuItem(item) {
    const safeItem = item && typeof item === 'object' ? item : {};
    return {
      itemName: typeof safeItem.itemName === 'string' ? safeItem.itemName : '',
      url: typeof safeItem.url === 'string' ? safeItem.url : ''
    };
  }
});
