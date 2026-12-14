/* 床位狀態 */
(function () {
  if (!document.getElementById("staff-content")) return;

  var CATEGORIES = [
    { key: "single_room_beds", label: "單人房", icon: "bed" },
    { key: "double_room_beds", label: "雙人房", icon: "group", suffixes: [1, 2] },
    { key: "insured_quad_room_beds", label: "健保四人房", icon: "groups", suffixes: [1, 2, 3, 5] },
    { key: "insured_double_room_beds", label: "健保雙人房", icon: "group", suffixes: [1, 2] }
  ];
  var GENDERS = [["", "未設定", "remove"], ["男", "男", "male"], ["女", "女", "female"]];

  var data = document.getElementById("bed-structure-data");
  var structure = data ? JSON.parse(data.textContent) : {};
  var sections = document.getElementById("bed-status-sections");
  var editButton = document.getElementById("bed-status-edit");
  var saveButton = document.getElementById("bed-status-save");
  var cancelButton = document.getElementById("bed-status-cancel");
  var saveCount = document.getElementById("bed-status-save-count");
  var flash = document.getElementById("bed-status-flash");
  var committed = {};
  var working = {};
  var editing = false;

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function ids(category) { return structure[category.key] || []; }

  /* 床位展開 */
  function labels(category, id) {
    return category.suffixes ? category.suffixes.map(function (n) { return id + "-" + n; }) : [id];
  }
  function occupancy(state, category, id) {
    var entry = state[category.key][id];
    return category.suffixes ? entry.beds : [entry];
  }
  function setBed(state, category, id, i, value) {
    if (category.suffixes) state[category.key][id].beds[i] = value;
    else state[category.key][id] = value;
  }

  function normalize(server) {
    var state = {};
    CATEGORIES.forEach(function (category) {
      state[category.key] = {};
      ids(category).forEach(function (id) {
        var saved = server[category.key] && server[category.key][id];
        state[category.key][id] = category.suffixes ? {
          gender: (saved && saved.gender) || "",
          beds: category.suffixes.map(function (_, i) { return !!(saved && saved.beds && saved.beds[i]); })
        } : saved === true;
      });
    });
    return state;
  }

  function changes() {
    var count = 0;
    CATEGORIES.forEach(function (category) {
      ids(category).forEach(function (id) {
        var before = occupancy(committed, category, id);
        occupancy(working, category, id).forEach(function (bed, i) { if (bed !== before[i]) count++; });
        if (category.suffixes && working[category.key][id].gender !== committed[category.key][id].gender) count++;
      });
    });
    return count;
  }

  function icon(name, extra) {
    var node = UI.el("span", "material-symbols-outlined" + (extra ? " " + extra : ""), name);
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function chip(category, id, i, text) {
    var occupied = occupancy(working, category, id)[i];
    var label = labels(category, id)[i];
    var hold = Staff.holdsByLabel[label];
    var node = UI.el("button", "chip bed-status-chip" +
      (occupied ? "" : " bed-status-chip--free") +
      (occupied !== occupancy(committed, category, id)[i] ? " bed-status-chip--pending" : "") +
      (editing ? " bed-status-chip--editable" : "") +
      (hold ? " bed-status-chip--held" : ""));
    node.type = "button";
    node.disabled = !editing;
    var description = label + (occupied ? " 占用" : " 空床");
    if (hold) {
      node.title = ["已預卡", hold.patientName, hold.doctor && hold.doctor + " 醫師", hold.transferUnit && "轉入:" + hold.transferUnit]
        .filter(Boolean).join("・");
      description += "・" + node.title;
      node.append(icon("bookmark", "bed-status-chip__held-icon"));
    }
    node.setAttribute("aria-label", description);
    node.append(UI.el("span", "", text));
    node.addEventListener("click", function () {
      setBed(working, category, id, i, !occupied);
      render();
    });
    return node;
  }

  function genderControl(category, id) {
    var room = working[category.key][id];
    if (!editing) {
      var badge = UI.el("span", "bed-status-gender-badge");
      badge.setAttribute("aria-label", room.gender || "未設定");
      var current = GENDERS.filter(function (g) { return g[0] === room.gender; })[0] || GENDERS[0];
      badge.append(icon(current[2]));
      return badge;
    }
    var group = UI.el("div", "bed-status-segmented" +
      (room.gender !== committed[category.key][id].gender ? " bed-status-segmented--pending" : ""));
    GENDERS.forEach(function (gender) {
      var segment = UI.el("button", "bed-status-segment" + (room.gender === gender[0] ? " bed-status-segment--selected" : ""));
      segment.type = "button";
      segment.setAttribute("aria-label", gender[1]);
      segment.append(icon(gender[2]));
      segment.addEventListener("click", function () {
        room.gender = gender[0];
        render();
      });
      group.append(segment);
    });
    return group;
  }

  function roomTile(category, id) {
    var tile = UI.el("div", "bed-status-room-tile");
    var head = UI.el("div", "bed-status-room-tile__head");
    var beds = UI.el("div", "bed-status-room-tile__beds");
    head.append(UI.el("span", "bed-status-room-tile__number", id), genderControl(category, id));
    category.suffixes.forEach(function (suffix, i) { beds.append(chip(category, id, i, String(suffix))); });
    tile.append(head, beds);
    return tile;
  }

  function card(category) {
    var all = [];
    ids(category).forEach(function (id) { all = all.concat(occupancy(working, category, id)); });
    var free = all.filter(function (occupied) { return !occupied; }).length;

    var node = UI.el("div", "bed-status-card");
    var head = UI.el("div", "bed-status-card__head");
    var title = UI.el("div", "bed-status-card__title-group");
    title.append(icon(category.icon), UI.el("span", "bed-status-card__title", category.label));
    head.append(title, UI.el("span", "chip chip--tint", free === 0 ? "客滿" : "剩 " + free + "/" + all.length + " 床"));

    var grid = UI.el("div", "bed-status-grid" + (category.suffixes ? " bed-status-grid--rooms" : ""));
    ids(category).forEach(function (id) {
      grid.append(category.suffixes ? roomTile(category, id) : chip(category, id, 0, id));
    });
    node.append(head, grid);
    return node;
  }

  function render() {
    if (!sections) return;
    sections.replaceChildren.apply(sections, CATEGORIES.map(card));
    var count = changes();
    saveCount.textContent = count ? "(" + count + ")" : "";
    saveButton.disabled = !count;
    editButton.hidden = editing;
    saveButton.hidden = cancelButton.hidden = !editing;
  }

  function load() {
    if (!sections) return;
    APP.api("/bed-status").then(function (server) {
      committed = normalize(server);
      working = clone(committed);
      flash.textContent = "";
      render();
    }).catch(function () { Staff.message(sections, "床位狀態載入失敗,請重新整理再試。"); });
  }

  function leaveEdit() {
    editing = false;
    render();
  }

  if (editButton) {
    editButton.addEventListener("click", function () {
      editing = true;
      flash.textContent = "";
      render();
    });
    cancelButton.addEventListener("click", function () {
      working = clone(committed);
      flash.textContent = "";
      leaveEdit();
    });
    saveButton.addEventListener("click", function () {
      var count = changes();
      if (!count) return;
      saveButton.disabled = true;
      APP.api("/bed-status", "PUT", working).then(function () {
        committed = clone(working);
        leaveEdit();
        flash.textContent = "已儲存 " + count + " 處變更。";
      }).catch(function () {
        flash.textContent = "儲存失敗,請稍後再試。";
        saveButton.disabled = false;
      });
    });
  }

  Staff.beds = {
    reload: load,
    redraw: function () { if (Object.keys(working).length) render(); },

    fillSelect: function (select) {
      CATEGORIES.forEach(function (category) {
        if (!ids(category).length) return;
        var group = UI.el("optgroup");
        group.label = category.label;
        ids(category).forEach(function (id) {
          labels(category, id).forEach(function (label) { group.append(new Option(label, label)); });
        });
        select.append(group);
      });
    },

    /* 讀改寫 */
    occupy: function (target) {
      return APP.api("/bed-status").then(function (server) {
        var state = normalize(server);
        CATEGORIES.forEach(function (category) {
          ids(category).forEach(function (id) {
            var i = labels(category, id).indexOf(target);
            if (i !== -1) setBed(state, category, id, i, true);
          });
        });
        return APP.api("/bed-status", "PUT", state);
      });
    }
  };
  Staff.loaders.push({ run: load });
})();
