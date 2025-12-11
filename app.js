$(function () {
  var yearEl = $("#year");
  if (yearEl.length) yearEl.text(new Date().getFullYear());

  var tabs = $("#tabs").tabs();
  var tabCounter = 0;
  var previewTable = $("#previewTable");
  var messages = $("#messages");
  var maxCells = 20000;

  function showMessage(text) {
    messages.text(text || "");
  }

  function clamp(n) {
    if (n < -50) return -50;
    if (n > 50) return 50;
    return n;
  }

  function buildTableHtml(rs, re, cs, ce) {
    var thead = '<thead><tr><th class="corner" aria-hidden="true">×</th>';
    for (var c = cs; c <= ce; c++) {
      thead += '<th scope="col">' + c + "</th>";
    }
    thead += "</tr></thead>";
    var tbody = "<tbody>";
    for (var r = rs; r <= re; r++) {
      tbody += "<tr>";
      tbody += '<th scope="row" class="stub">' + r + "</th>";
      for (var cc = cs; cc <= ce; cc++) {
        tbody += "<td>" + r * cc + "</td>";
      }
      tbody += "</tr>";
    }
    tbody += "</tbody>";
    return thead + tbody;
  }

  function getCurrentRanges() {
    var rs = parseInt($("#rowStart").val(), 10);
    var re = parseInt($("#rowEnd").val(), 10);
    var cs = parseInt($("#colStart").val(), 10);
    var ce = parseInt($("#colEnd").val(), 10);
    if (isNaN(rs) || isNaN(re) || isNaN(cs) || isNaN(ce)) return null;
    rs = clamp(rs);
    re = clamp(re);
    cs = clamp(cs);
    ce = clamp(ce);
    if (rs > re) {
      var t1 = rs;
      rs = re;
      re = t1;
    }
    if (cs > ce) {
      var t2 = cs;
      cs = ce;
      ce = t2;
    }
    var rows = re - rs + 1;
    var cols = ce - cs + 1;
    return { rs: rs, re: re, cs: cs, ce: ce, rows: rows, cols: cols };
  }

  function updatePreviewIfValid() {
    if (!$("#table-form").valid()) {
      previewTable.empty();
      return;
    }
    var r = getCurrentRanges();
    if (!r) {
      previewTable.empty();
      return;
    }
    if (r.rows * r.cols > maxCells) {
      previewTable.empty();
      showMessage("That table is too large (" + r.rows + "×" + r.cols + "). Please narrow the ranges.");
      return;
    }
    var html = buildTableHtml(r.rs, r.re, r.cs, r.ce);
    previewTable.html(html);
    showMessage("Previewing a " + r.rows + " × " + r.cols + " table.");
  }

  function addTabCheckbox(selector, labelText) {
    var item = $('<label class="tab-select-item"><input type="checkbox" class="tab-select" data-tab="' + selector + '"> ' + labelText + "</label>");
    $("#tabSelectionList").append(item);
  }

  function removeTab(selector) {
    if (selector === "#tab-controls") return;
    var panelId = selector.substring(1);
    $('#tabs .ui-tabs-nav li[data-tab="' + selector + '"]').remove();
    $("#" + panelId).remove();
    $('#tabSelectionList .tab-select-item').has('input[data-tab="' + selector + '"]').remove();
    tabs.tabs("refresh");
  }

  function createTableTab(rs, re, cs, ce) {
    var rows = re - rs + 1;
    var cols = ce - cs + 1;
    if (rows * cols > maxCells) {
      showMessage("That table is too large (" + rows + "×" + cols + "). Please narrow the ranges.");
      return;
    }
    var id = "tab-" + (++tabCounter);
    var selector = "#" + id;
    var labelText = "[" + cs + "…" + ce + "] × [" + rs + "…" + re + "]";
    var li = $('<li data-tab="' + selector + '"><a href="' + selector + '">' + labelText + '</a><span class="tab-close" data-tab="' + selector + '">×</span></li>');
    tabs.find(".ui-tabs-nav").append(li);
    var panel = $('<div id="' + id + '" class="table-panel"></div>');
    var html = buildTableHtml(rs, re, cs, ce);
    panel.append('<div class="table-scroll"><table class="prod-table">' + html + "</table></div>");
    tabs.append(panel);
    tabs.tabs("refresh");
    tabs.tabs("option", "active", tabs.find(".ui-tabs-nav li").length - 1);
    addTabCheckbox(selector, labelText);
    showMessage("Saved a " + rows + " × " + cols + " table as a new tab.");
  }

  $.validator.addMethod("intInRange", function (value, element) {
    if (value === "" || !/^-?\d+$/.test(value)) return false;
    var n = parseInt(value, 10);
    return n >= -50 && n <= 50;
  }, "Enter an integer between -50 and 50.");

  $.validator.addMethod("lteField", function (value, element, selector) {
    if (value === "" || !/^-?\d+$/.test(value)) return false;
    var a = parseInt(value, 10);
    var b = parseInt($(selector).val(), 10);
    if (isNaN(b)) return true;
    return a <= b;
  }, "Minimum must be ≤ maximum.");

  $.validator.addMethod("gteField", function (value, element, selector) {
    if (value === "" || !/^-?\d+$/.test(value)) return false;
    var a = parseInt(value, 10);
    var b = parseInt($(selector).val(), 10);
    if (isNaN(b)) return true;
    return a >= b;
  }, "Maximum must be ≥ minimum.");

  var validator = $("#table-form").validate({
    rules: {
      colStart: { required: true, intInRange: true, lteField: "#colEnd" },
      colEnd: { required: true, intInRange: true, gteField: "#colStart" },
      rowStart: { required: true, intInRange: true, lteField: "#rowEnd" },
      rowEnd: { required: true, intInRange: true, gteField: "#rowStart" }
    },
    messages: {
      colStart: { required: "Enter the minimum column value." },
      colEnd: { required: "Enter the maximum column value." },
      rowStart: { required: "Enter the minimum row value." },
      rowEnd: { required: "Enter the maximum row value." }
    },
    errorPlacement: function (error, element) {
      var id = element.attr("id");
      $("#err-" + id).empty().append(error);
    },
    highlight: function (element) {
      element.style.borderColor = "#b00020";
    },
    unhighlight: function (element) {
      element.style.borderColor = "#777";
    },
    invalidHandler: function () {
      showMessage("Please fix the indicated fields.");
    },
    submitHandler: function () {
      var r = getCurrentRanges();
      if (!r) {
        showMessage("Please enter valid ranges.");
        return false;
      }
      createTableTab(r.rs, r.re, r.cs, r.ce);
      return false;
    }
  });

  function initSlider(fieldId, min, max) {
    var slider = $("#slider-" + fieldId);
    var input = $("#" + fieldId);
    slider.slider({
      min: min,
      max: max,
      value: 0,
      slide: function (event, ui) {
        input.val(ui.value);
        validator.element(input);
        updatePreviewIfValid();
      },
      change: function (event, ui) {
        input.val(ui.value);
        validator.element(input);
        updatePreviewIfValid();
      }
    });
    input.on("input", function () {
      var v = $(this).val();
      if (/^-?\d+$/.test(v)) {
        var n = parseInt(v, 10);
        if (n < min) n = min;
        if (n > max) n = max;
        slider.slider("value", n);
      }
      validator.element(this);
      updatePreviewIfValid();
    });
  }

  initSlider("colStart", -50, 50);
  initSlider("colEnd", -50, 50);
  initSlider("rowStart", -50, 50);
  initSlider("rowEnd", -50, 50);

  $("#deleteSelectedTabs").on("click", function () {
    $(".tab-select:checked").each(function () {
      var selector = $(this).data("tab");
      removeTab(selector);
    });
  });

  $(document).on("click", ".tab-close", function () {
    var selector = $(this).data("tab");
    removeTab(selector);
  });

  $("#resetBtn").on("click", function () {
    $("#table-form")[0].reset();
    $(".err").empty();
    validator.resetForm();
    $("input[type='number']").css("borderColor", "#777");
    previewTable.empty();
    showMessage("Cleared. Adjust sliders or enter values, then preview or save a new tab.");
  });

  showMessage("Enter integers from -50 to 50 or use the sliders. Live preview updates when entries are valid.");
});
