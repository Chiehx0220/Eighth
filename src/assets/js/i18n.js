(function () {
  var STORAGE_KEY = "lang";
  var DEFAULT_LANG = "zh";

  var TRANSLATIONS = {
    zh: {
      "hospital": "三總松山分院",
      "siteName": "8 樓病房小幫手",
      "group.stay": "住院中",
      "group.help": "需要幫忙",
      "group.say": "想跟醫院說",
      "home.wardDesc": "認識 8 樓",
      "home.visitDesc": "會客時間與請假",
      "home.partnersDesc": "看護與剪髮",
      "home.partners": "合作廠商",
      "home.rooms": "換病房",
      "home.roomsDesc": "單人・雙人房",
      "home.dining": "飲食",
      "home.diningDesc": "供餐時間・餐費・衛教",
      "home.price": "查價格",
      "home.priceDesc": "自費品項",
      "home.out": "準備出院",
      "home.outDesc": "流程・證明",
      "complain": "投訴反映",
      "complainDesc": "遇到不便",
      "thanks": "感謝函",
      "thanksDesc": "謝謝醫護",
      "home.visit": "探病・外出",
      "home.ward": "病房介紹",
      skip: "跳到主要內容",
      back: "返回上一頁",
      theme: "切換日間/夜間模式",
      fontGroup: "字體大小",
      fontSmaller: "縮小字體",
      fontLarger: "放大字體",
      language: "語言",
      footerDisclaimer: "如頁面資訊與現場公告不一致,請以護理站現場說明為準。"
    },
    en: {
      "hospital": "TSGH Songshan Branch",
      "siteName": "Ward 8 Helper",
      "group.stay": "Your stay",
      "group.help": "Need help",
      "group.say": "Tell us",
      "home.wardDesc": "About the 8th floor",
      "home.visitDesc": "Hours and leave",
      "home.partnersDesc": "Carers and haircuts",
      "home.partners": "Partner Vendors",
      "home.rooms": "Change room",
      "home.roomsDesc": "Private or double",
      "home.dining": "Meals",
      "home.diningDesc": "Times, prices, diet tips",
      "home.price": "Prices",
      "home.priceDesc": "Self-pay items",
      "home.out": "Going home",
      "home.outDesc": "Process and medical certificates",
      "complain": "Complaint",
      "complainDesc": "Something went wrong",
      "thanks": "Thank-you note",
      "thanksDesc": "For those who cared for you",
      "home.visit": "Visiting",
      "home.ward": "Ward info",
      skip: "Skip to main content",
      back: "Back",
      theme: "Toggle light/dark mode",
      fontGroup: "Font size",
      fontSmaller: "Decrease font size",
      fontLarger: "Increase font size",
      language: "Language",
      footerDisclaimer: "If the information on this page differs from on-site notices, please follow the nursing station's explanation."
    },
    id: {
      "hospital": "RS TSGH Cabang Songshan",
      "siteName": "Pembantu Bangsal 8",
      "group.stay": "Rawat inap",
      "group.help": "Bantuan",
      "group.say": "Masukan",
      "home.wardDesc": "Kenali lantai 8",
      "home.visitDesc": "Jam besuk dan izin keluar",
      "home.partnersDesc": "Pendamping dan potong rambut",
      "home.partners": "Mitra Layanan",
      "home.rooms": "Ganti kamar",
      "home.roomsDesc": "Single atau double",
      "home.dining": "Makanan",
      "home.diningDesc": "Jadwal, harga, panduan diet",
      "home.price": "Cek harga",
      "home.priceDesc": "Item biaya sendiri",
      "home.out": "Persiapan pulang",
      "home.outDesc": "Proses dan surat keterangan medis",
      "complain": "Keluhan",
      "complainDesc": "Ada yang kurang nyaman",
      "thanks": "Ucapan terima kasih",
      "thanksDesc": "Untuk yang merawat Anda",
      "home.visit": "Kunjungan",
      "home.ward": "Info bangsal",
      skip: "Lompat ke konten utama",
      back: "Kembali",
      theme: "Ganti mode terang/gelap",
      fontGroup: "Ukuran huruf",
      fontSmaller: "Perkecil huruf",
      fontLarger: "Perbesar huruf",
      language: "Bahasa",
      footerDisclaimer: "Jika informasi di halaman ini berbeda dengan pengumuman di lokasi, silakan mengikuti penjelasan dari pos perawat."
    },
    vi: {
      "hospital": "BV TSGH chi nhánh Tùng Sơn",
      "siteName": "Trợ thủ khoa 8",
      "group.stay": "Nội trú",
      "group.help": "Hỗ trợ",
      "group.say": "Góp ý",
      "home.wardDesc": "Tìm hiểu tầng 8",
      "home.visitDesc": "Giờ thăm và xin ra ngoài",
      "home.partnersDesc": "Người chăm sóc và cắt tóc",
      "home.partners": "Đối tác dịch vụ",
      "home.rooms": "Đổi phòng",
      "home.roomsDesc": "Phòng đơn hoặc đôi",
      "home.dining": "Ăn uống",
      "home.diningDesc": "Giờ ăn, giá, hướng dẫn",
      "home.price": "Tra giá",
      "home.priceDesc": "Mục tự chi trả",
      "home.out": "Chuẩn bị xuất viện",
      "home.outDesc": "Quy trình và giấy chứng nhận y tế",
      "complain": "Khiếu nại",
      "complainDesc": "Gặp điều bất tiện",
      "thanks": "Thư cảm ơn",
      "thanksDesc": "Gửi người đã chăm sóc bạn",
      "home.visit": "Thăm bệnh",
      "home.ward": "Giới thiệu khoa",
      skip: "Chuyển đến nội dung chính",
      back: "Quay lại",
      theme: "Chuyển chế độ sáng/tối",
      fontGroup: "Cỡ chữ",
      fontSmaller: "Giảm cỡ chữ",
      fontLarger: "Tăng cỡ chữ",
      language: "Ngôn ngữ",
      footerDisclaimer: "Nếu thông tin trên trang này khác với thông báo tại chỗ, vui lòng theo hướng dẫn của trạm điều dưỡng."
    }
  };

  var LANG_NAMES = { zh: "中文", en: "English", id: "Bahasa Indonesia", vi: "Tiếng Việt" };

  var menuItemEls = {};

  function applyLang(lang) {
    var dict = TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANG];

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (dict[key] !== undefined) el.textContent = dict[key];
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (dict[key] !== undefined) el.setAttribute("aria-label", dict[key]);
    });

    document.querySelectorAll("[data-i18n-dynamic]").forEach(function (el) {
      var value = el.getAttribute("data-i18n-" + lang);
      if (value) el.textContent = value;
    });

    document.documentElement.setAttribute("lang", lang === "zh" ? "zh-Hant" : lang);

    Object.keys(menuItemEls).forEach(function (code) {
      menuItemEls[code].setAttribute("aria-current", code === lang ? "true" : "false");
    });
  }

  var saved = localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;
  applyLang(saved);

  var toggle = document.getElementById("lang-toggle");
  var menu = document.getElementById("lang-menu");

  if (toggle && menu) {
    var closeMenu;
    Object.keys(LANG_NAMES).forEach(function (code) {
      var li = document.createElement("li");
      var item = document.createElement("button");
      item.type = "button";
      item.className = "lang-menu__item";
      item.setAttribute("role", "menuitem");
      item.setAttribute("lang", code === "zh" ? "zh-Hant" : code);
      item.textContent = LANG_NAMES[code];
      item.addEventListener("click", function () {
        localStorage.setItem(STORAGE_KEY, code);
        applyLang(code);
        closeMenu();
        toggle.focus();
      });
      menuItemEls[code] = item;
      li.appendChild(item);
      menu.appendChild(li);
    });

    applyLang(saved);

    closeMenu = window.UI.popup(toggle, menu);
  }
})();
