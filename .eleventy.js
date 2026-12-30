const yaml = require("js-yaml");
const fs = require("fs");
const path = require("path");
const CleanCSS = require("clean-css");
const { minify: minifyJs } = require("terser");
const { minify: minifyHtml } = require("html-minifier-terser");

const isBuild = process.env.ELEVENTY_RUN_MODE === "build";

module.exports = function (eleventyConfig) {
  eleventyConfig.addDataExtension("yaml", (contents) => yaml.load(contents));
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/admin");

  if (isBuild) {
    eleventyConfig.addTransform("htmlmin", async function (content) {
      if (!this.page.outputPath || !this.page.outputPath.endsWith(".html")) {
        return content;
      }
      return minifyHtml(content, {
        collapseWhitespace: true,
        removeComments: true,
        collapseBooleanAttributes: true,
        removeRedundantAttributes: true,
        removeScriptTypeAttributes: true,
        removeStyleLinkTypeAttributes: true,
        useShortDoctype: true,
        minifyCSS: true,
        minifyJS: true
      });
    });

    eleventyConfig.on("eleventy.after", async ({ dir }) => {
      const cssPath = path.join(dir.output, "assets/css/style.css");
      if (fs.existsSync(cssPath)) {
        const output = new CleanCSS().minify(fs.readFileSync(cssPath, "utf8"));
        fs.writeFileSync(cssPath, output.styles);
      }

      const jsDir = path.join(dir.output, "assets/js");
      for (const name of fs.readdirSync(jsDir, { recursive: true })) {
        const jsPath = path.join(jsDir, name);
        if (name.endsWith(".js")) {
          const result = await minifyJs(fs.readFileSync(jsPath, "utf8"));
          fs.writeFileSync(jsPath, result.code);
        }
      }
    });
  }

  eleventyConfig.addFilter("findByType", function (list, type) {
    return (list || []).find((item) => item.type === type);
  });

  eleventyConfig.addFilter("pluckLabel", function (beds) {
    return (beds || []).map((bed) => bed.label);
  });

  eleventyConfig.addFilter("pluckRoom", function (rooms) {
    return (rooms || []).map((room) => room.room);
  });

  eleventyConfig.addFilter("availableBeds", function (beds) {
    return (beds || []).filter((bed) => !bed.occupied).length;
  });

  /* 商店:大樓分組 · 時段轉欄 · 全休日移頁尾 */
  eleventyConfig.addFilter("shopBoard", function (stores) {
    const list = stores || [];
    const short = (row) => (row && row.open ? [row.open, row.close].map((time) => time.replace(/:00$/, "")).join("–") : "");
    const timed = list.filter((store) => store.hours && store.hours.length);
    const days = [...new Map(timed.flatMap((store) => store.hours).map((row) => [row.days.zh, row.days])).values()];
    const rowOf = (store, day) => (store.hours || []).find((row) => row.days.zh === day.zh);
    const closedByAll = (day) => timed.every((store) => !rowOf(store, day)?.open);
    const columns = days.filter((day) => !closedByAll(day));
    const groups = new Map();
    for (const store of list) {
      const key = store.location?.zh || "";
      if (!groups.has(key)) groups.set(key, { location: store.location, stores: [] });
      groups.get(key).stores.push({
        ...store,
        cells: columns.map((day) => ({ day, text: short(rowOf(store, day)), listed: !!rowOf(store, day) }))
      });
    }
    /* 公休句:整句組合(語序差異) */
    const closed = days.filter(closedByAll).map((day) => ({
      zh: `${day.zh}皆休息`,
      en: `All closed on ${day.en || day.zh}`,
      id: `Hari ${day.id || day.zh} semua tutup`,
      vi: `${day.vi || day.zh} đều nghỉ`
    }));
    return { columns, closed, groups: [...groups.values()] };
  });

  /* 床號跳 4 */
  function bedNumber(i) {
    return i >= 4 ? i + 1 : i;
  }

  function roomBeds(room) {
    const beds = [];
    let i = 1;
    while (room[`bed${i}_occupied`] !== undefined) {
      beds.push({ label: `${room.room}-${bedNumber(i)}`, occupied: !!room[`bed${i}_occupied`] });
      i++;
    }
    return beds;
  }

  eleventyConfig.addFilter("flattenRoomBeds", function (rooms) {
    return (rooms || []).flatMap(roomBeds);
  });

  /* 床號清單:排除目標房型 */
  eleventyConfig.addFilter("bedLabelsExcluding", function (roomsData, excludeType) {
    const groups = [
      ["單人房", (data) => (data.single_room_beds || []).map((bed) => bed.label)],
      ...[["雙人房", "double_room_beds"], ["健保四人房", "insured_quad_room_beds"], ["健保雙人房", "insured_double_room_beds"]]
        .map(([type, key]) => [type, (data) => (data[key] || []).flatMap(roomBeds).map((bed) => bed.label)])
    ];
    return groups.filter(([type]) => type !== excludeType).flatMap(([, labels]) => labels(roomsData));
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    }
  };
};
