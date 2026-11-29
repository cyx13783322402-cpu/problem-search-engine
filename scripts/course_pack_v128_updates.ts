/**
 * 128 条课程知识库升级补丁（源自 laser-course-study 2026-11-28 更新版）：
 * - 新增 2 类物理量（线功率密度、电容量）与 11 项工程单位（角分/角秒、线功率密度、电容单位）
 * - 新增 6 条可计算公式（平行差、角分辨力、波片光程差、积分球散射损耗、电容储能、线功率密度）
 * - 重构与扩充 48 张只读参考知识卡（新增 11 张检测与计量标准参考卡，补全精确页码出处）
 * - 修正护目镜直径缩比折算方向及扩充 CRDS 样品镜双衰荡时间求法
 */
import type { Formula, FormulaRevision, QuantityKind, UnitDefinition } from '../contracts/src/models.ts';

export const ADDED_QUANTITY_KINDS: QuantityKind[] = [
  {
    "kindId": "linear_power_density",
    "zhName": "线功率密度",
    "defaultSymbol": "P_L",
    "dimension": {
      "length": 1,
      "mass": 1,
      "time": -3,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "canonicalUnitId": "W/m"
  },
  {
    "kindId": "capacitance",
    "zhName": "电容",
    "defaultSymbol": "C",
    "dimension": {
      "length": -2,
      "mass": -1,
      "time": 4,
      "current": 2,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "canonicalUnitId": "F"
  }
];

export const ADDED_UNITS: UnitDefinition[] = [
  {
    "unitId": "arcmin",
    "symbol": "′",
    "zhAliases": [
      "角分",
      "arcmin"
    ],
    "dimension": {
      "length": 0,
      "mass": 0,
      "time": 0,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "angle",
    "scaleToCanonical": 0.0002908882086657216,
    "offsetToCanonical": 0,
    "canonicalUnitId": "rad"
  },
  {
    "unitId": "arcsec",
    "symbol": "″",
    "zhAliases": [
      "角秒",
      "秒角",
      "arcsec"
    ],
    "dimension": {
      "length": 0,
      "mass": 0,
      "time": 0,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "angle",
    "scaleToCanonical": 0.00000484813681109536,
    "offsetToCanonical": 0,
    "canonicalUnitId": "rad"
  },
  {
    "unitId": "W/m",
    "symbol": "W/m",
    "zhAliases": [
      "瓦每米"
    ],
    "dimension": {
      "length": 1,
      "mass": 1,
      "time": -3,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 1,
    "offsetToCanonical": 0,
    "canonicalUnitId": "W/m"
  },
  {
    "unitId": "W/cm",
    "symbol": "W/cm",
    "zhAliases": [
      "瓦每厘米"
    ],
    "dimension": {
      "length": 1,
      "mass": 1,
      "time": -3,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 100,
    "offsetToCanonical": 0,
    "canonicalUnitId": "W/m"
  },
  {
    "unitId": "kW/cm",
    "symbol": "kW/cm",
    "zhAliases": [
      "千瓦每厘米"
    ],
    "dimension": {
      "length": 1,
      "mass": 1,
      "time": -3,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 100000,
    "offsetToCanonical": 0,
    "canonicalUnitId": "W/m"
  },
  {
    "unitId": "W/mm",
    "symbol": "W/mm",
    "zhAliases": [
      "瓦每毫米"
    ],
    "dimension": {
      "length": 1,
      "mass": 1,
      "time": -3,
      "current": 0,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 1000,
    "offsetToCanonical": 0,
    "canonicalUnitId": "W/m"
  },
  {
    "unitId": "F",
    "symbol": "F",
    "zhAliases": [
      "法",
      "法拉"
    ],
    "dimension": {
      "length": -2,
      "mass": -1,
      "time": 4,
      "current": 2,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 1,
    "offsetToCanonical": 0,
    "canonicalUnitId": "F"
  },
  {
    "unitId": "mF",
    "symbol": "mF",
    "zhAliases": [
      "毫法"
    ],
    "dimension": {
      "length": -2,
      "mass": -1,
      "time": 4,
      "current": 2,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 0.001,
    "offsetToCanonical": 0,
    "canonicalUnitId": "F"
  },
  {
    "unitId": "uF",
    "symbol": "μF",
    "zhAliases": [
      "微法",
      "uF"
    ],
    "dimension": {
      "length": -2,
      "mass": -1,
      "time": 4,
      "current": 2,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 0.000001,
    "offsetToCanonical": 0,
    "canonicalUnitId": "F"
  },
  {
    "unitId": "nF",
    "symbol": "nF",
    "zhAliases": [
      "纳法"
    ],
    "dimension": {
      "length": -2,
      "mass": -1,
      "time": 4,
      "current": 2,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 1e-9,
    "offsetToCanonical": 0,
    "canonicalUnitId": "F"
  },
  {
    "unitId": "pF",
    "symbol": "pF",
    "zhAliases": [
      "皮法"
    ],
    "dimension": {
      "length": -2,
      "mass": -1,
      "time": 4,
      "current": 2,
      "temperature": 0,
      "amount": 0,
      "luminousIntensity": 0
    },
    "semanticCategory": "plain",
    "scaleToCanonical": 1e-12,
    "offsetToCanonical": 0,
    "canonicalUnitId": "F"
  }
];

export const REMOVED_FORMULA_IDS: string[] = [
  "ref-gjb7367-gb32831-high-energy"
];

export const ADDED_FORMULAS: Formula[] = [
  {
    "formulaId": "formula-gjb-parallelism",
    "publishedRevisionId": "rev-formula-gjb-parallelism-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "formula-gjb-resolution",
    "publishedRevisionId": "rev-formula-gjb-resolution-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "formula-gjb-waveplate-opd",
    "publishedRevisionId": "rev-formula-gjb-waveplate-opd-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "formula-gjb-scattering-loss",
    "publishedRevisionId": "rev-formula-gjb-scattering-loss-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "formula-laser-capacitor-energy",
    "publishedRevisionId": "rev-formula-laser-capacitor-energy-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "formula-laser-linear-power-density",
    "publishedRevisionId": "rev-formula-laser-linear-power-density-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-surface-inspection-principles",
    "publishedRevisionId": "rev-ref-surface-inspection-principles-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-spectral-reflectance-monitoring",
    "publishedRevisionId": "rev-ref-spectral-reflectance-monitoring-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-stokes-poincare-measurement",
    "publishedRevisionId": "rev-ref-stokes-poincare-measurement-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-lidt-diagnostics-comparability",
    "publishedRevisionId": "rev-ref-lidt-diagnostics-comparability-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-calorimetry-response-and-loss",
    "publishedRevisionId": "rev-ref-calorimetry-response-and-loss-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-near-field-quality-metrics",
    "publishedRevisionId": "rev-ref-near-field-quality-metrics-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-beam-propagation-measurement",
    "publishedRevisionId": "rev-ref-beam-propagation-measurement-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-electrical-pulse-measurement",
    "publishedRevisionId": "rev-ref-electrical-pulse-measurement-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-bpp-gaussian-reference",
    "publishedRevisionId": "rev-ref-bpp-gaussian-reference-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-uncertainty-evaluation",
    "publishedRevisionId": "rev-ref-uncertainty-evaluation-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  },
  {
    "formulaId": "ref-pulse-energy-power-definitions",
    "publishedRevisionId": "rev-ref-pulse-energy-power-definitions-1",
    "latestDraftRevisionId": null,
    "status": "published",
    "createdAt": "2026-11-26T20:15:00+08:00",
    "updatedAt": "2026-11-26T20:15:00+08:00"
  }
];

export const ADDED_REVISIONS: FormulaRevision[] = [
  {
    "revisionId": "rev-formula-gjb-parallelism-1",
    "formulaId": "formula-gjb-parallelism",
    "versionNumber": 1,
    "status": "published",
    "title": "光学元件平行差（GJB 1487-92 方法 106 自准直仪法 / 方法 107 干涉法）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\theta = \\frac{M\\lambda}{2nD}\\;(\\text{干涉法});\\quad \\theta = \\frac{y}{2nf'}\\;(\\text{自准直法});\\quad \\theta('') = 206265\\cdot\\theta(\\text{rad})",
    "displayText": "等厚干涉法 θ = M·λ / (2·n·D)；自准直仪法 θ = y / (2·n·f′)（rad，乘 206265 得角秒″）",
    "readOnlyReference": false,
    "examFocusWeight": 10,
    "examFocusTag": "国军标GJB1487·平行差",
    "keywords": [
      "平行差",
      "楔角",
      "干涉条纹法",
      "自准直仪法",
      "GJB 1487",
      "等厚干涉",
      "像点间距",
      "方法106",
      "方法107"
    ],
    "notes": "依据 GJB 1487-92 方法 106（式 10，θ > 1′ 宜用自准直仪法）与方法 107（式 12，θ < 1′ 宜用等厚平面干涉法）。角度输出为 SI 弧度 rad，乘以 206265 折合角秒 (″)。",
    "source": "GJB 1487-92 方法 106 / 方法 107（式 10、式 12）",
    "slots": [
      {
        "slotId": "slot-par-theta-int",
        "localVarId": "theta_int",
        "displaySymbol": "θ_干涉",
        "kindId": "angle",
        "definition": "干涉条纹法平行差",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-theta-auto",
        "localVarId": "theta_auto",
        "displaySymbol": "θ_自准",
        "kindId": "angle",
        "definition": "自准直仪法平行差",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-m",
        "localVarId": "m_fringe",
        "displaySymbol": "M",
        "kindId": "dimensionless",
        "objectRole": "fringe_count",
        "definition": "有效口径内干涉条纹数",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-lam",
        "localVarId": "lam",
        "displaySymbol": "λ",
        "kindId": "wavelength",
        "definition": "单色测试光波长",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-n",
        "localVarId": "n_ref",
        "displaySymbol": "n",
        "kindId": "refractive_index",
        "definition": "被测元件折射率",
        "canonicalUnitId": "1",
        "domain": {
          "min": 1,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-d",
        "localVarId": "d_eff",
        "displaySymbol": "D",
        "kindId": "diameter",
        "objectRole": "aperture",
        "definition": "被测元件有效口径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-y",
        "localVarId": "y_sep",
        "displaySymbol": "y",
        "kindId": "distance",
        "objectRole": "image_sep",
        "definition": "分划板二自准直像间距",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "slotId": "slot-par-f",
        "localVarId": "f_obj",
        "displaySymbol": "f'",
        "kindId": "focal_length",
        "definition": "自准直仪前置物镜焦距",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-gjb-parallelism-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-par-interferometry",
        "title": "等厚平面干涉法求平行差 θ = M·λ / (2·n·D)",
        "targetSlotId": "slot-par-theta-int",
        "inputSlotIds": [
          "slot-par-m",
          "slot-par-lam",
          "slot-par-n",
          "slot-par-d"
        ],
        "constantIds": [],
        "rhs": "(m_fringe * lam) / (2 * n_ref * d_eff)",
        "guards": [
          "m_fringe > 0",
          "lam > 0",
          "n_ref > 1",
          "d_eff > 0"
        ],
        "stepTemplates": [
          "① 统一测试波长 λ 与有效口径 D 至 m",
          "② 按 GJB 1487-92 式(12)计算平行差 θ = Mλ / (2nD) (rad) 并折算角秒″"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "solveFormId": "sf-par-autocollimator",
        "title": "自准直仪法求平行差 θ = y / (2·n·f′)",
        "targetSlotId": "slot-par-theta-auto",
        "inputSlotIds": [
          "slot-par-y",
          "slot-par-n",
          "slot-par-f"
        ],
        "constantIds": [],
        "rhs": "y_sep / (2 * n_ref * f_obj)",
        "guards": [
          "y_sep > 0",
          "n_ref > 1",
          "f_obj > 0"
        ],
        "stepTemplates": [
          "① 统一二像间距 y 与前置物镜焦距 f′ 至 m",
          "② 按 GJB 1487-92 式(10)计算平行差 θ = y / (2nf′) (rad) 并折算角秒″"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-parallelism-1"
      },
      {
        "solveFormId": "sf-par-auto-y",
        "title": "自准直仪法已知允许平行差 θ 反算两反射像点间距 y = 2·n·f′·θ",
        "targetSlotId": "slot-par-y",
        "inputSlotIds": [
          "slot-par-theta-auto",
          "slot-par-n",
          "slot-par-f"
        ],
        "constantIds": [],
        "rhs": "2 * n_ref * f_obj * theta_auto",
        "guards": [
          "theta_auto > 0",
          "n_ref > 1",
          "f_obj > 0"
        ],
        "stepTemplates": [
          "① 将允许平行差 θ 换算为弧度 rad、焦距 f′ 换算为 m",
          "② 按 GJB 1487-92 式(10)反算二像点间距 y = 2·n·f′·θ (m)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-parallelism-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-par-1",
        "solveFormId": "sf-par-interferometry",
        "kind": "complete",
        "promptText": "按国军标用干涉条纹法测熔石英（折射率 n = 1.50）窗口平行差，有效口径 D = 25.4 mm，λ = 632.8 nm，观测到 m = 6 条干涉条纹，求平行差 θ。",
        "knownInputs": {
          "slot-par-m": {
            "value": 6,
            "unitId": "1"
          },
          "slot-par-lam": {
            "value": 632.8,
            "unitId": "nm"
          },
          "slot-par-n": {
            "value": 1.5,
            "unitId": "1"
          },
          "slot-par-d": {
            "value": 25.4,
            "unitId": "mm"
          }
        },
        "targetKindId": "angle",
        "expectedValue": 0.00004982677165354331,
        "expectedUnitId": "rad",
        "tolerance": 1e-7,
        "expectedStatus": "computable",
        "notes": "约 4.983e-5 rad (10.28″)",
        "revisionId": "rev-formula-gjb-parallelism-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-gjb-resolution-1",
    "formulaId": "formula-gjb-resolution",
    "versionNumber": 1,
    "status": "published",
    "title": "光学元件分辨力（GJB 1487-92 方法 108）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\alpha = \\frac{2b}{f'}\\;(\\text{rad}),\\quad \\alpha('') = 206265\\cdot\\frac{2b}{f'}",
    "displayText": "分辨力 α = 2·b / f′（rad，乘 206265 折合角秒″）",
    "readOnlyReference": false,
    "examFocusWeight": 9,
    "examFocusTag": "国军标GJB1487·分辨力",
    "keywords": [
      "分辨力",
      "分辨率",
      "分辨率板",
      "线宽",
      "平行光管",
      "GJB 1487",
      "方法108"
    ],
    "notes": "依据 GJB 1487-92 方法 108 式(13)：b 为分辨极限图案对应线宽，f′ 为平行光管物镜焦距，角度结果乘 206265 得角秒 (″)。",
    "source": "GJB 1487-92 方法 108（式 13）",
    "slots": [
      {
        "slotId": "slot-res-alpha",
        "localVarId": "alpha_res",
        "displaySymbol": "α",
        "kindId": "angle",
        "definition": "光学元件分辨力",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-resolution-1"
      },
      {
        "slotId": "slot-res-b",
        "localVarId": "b_line",
        "displaySymbol": "b",
        "kindId": "distance",
        "objectRole": "line_width",
        "definition": "分辨极限图案线宽",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-resolution-1"
      },
      {
        "slotId": "slot-res-f",
        "localVarId": "f_col",
        "displaySymbol": "f'",
        "kindId": "focal_length",
        "definition": "平行光管物镜焦距",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-gjb-resolution-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-res-gjb",
        "title": "计算光学元件分辨力 α = 2·b / f′",
        "targetSlotId": "slot-res-alpha",
        "inputSlotIds": [
          "slot-res-b",
          "slot-res-f"
        ],
        "constantIds": [],
        "rhs": "(2 * b_line) / f_col",
        "guards": [
          "b_line > 0",
          "f_col > 0"
        ],
        "stepTemplates": [
          "① 统一分辨极限线宽 b 与平行光管焦距 f′ 至 m",
          "② 按 GJB 1487-92 式(13)计算 α = 2b / f′ (rad) 并折算角秒″"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-resolution-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-res-1",
        "solveFormId": "sf-res-gjb",
        "kind": "complete",
        "promptText": "按国军标测试光学元件分辨力，平行光管物镜焦距 f' = 1000 mm，分辨率板极限线宽 b = 0.015 mm，求元件分辨力 α。",
        "knownInputs": {
          "slot-res-b": {
            "value": 0.015,
            "unitId": "mm"
          },
          "slot-res-f": {
            "value": 1000,
            "unitId": "mm"
          }
        },
        "targetKindId": "angle",
        "expectedValue": 0.00003,
        "expectedUnitId": "rad",
        "tolerance": 1e-7,
        "expectedStatus": "computable",
        "notes": "3.0e-5 rad (约 6.19″)",
        "revisionId": "rev-formula-gjb-resolution-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-gjb-waveplate-opd-1",
    "formulaId": "formula-gjb-waveplate-opd",
    "versionNumber": 1,
    "status": "published",
    "title": "波片相位延迟与光程差（GJB 1487-92 方法 111）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\delta = \\arccos\\!\\left(\\frac{I_{11}-I_9}{I_{11}+I_9}\\right) + 2m\\pi,\\quad \\Delta = \\frac{\\lambda}{2\\pi}\\delta",
    "displayText": "相位差 δ = arccos((I₁₁ - I₉) / (I₁₁ + I₉))（m=0 主值）；光程差 Δ = (λ / 2π)·δ",
    "readOnlyReference": false,
    "examFocusWeight": 8,
    "examFocusTag": "国军标GJB1487·波片光程差",
    "keywords": [
      "波片光程差",
      "波片相位延迟",
      "相位延迟",
      "正交光强",
      "GJB 1487",
      "方法111"
    ],
    "notes": "依据 GJB 1487-92 方法 111（式 16、式 17）：I₁₁、I₉ 为正交两路光电接收器输出光强（可同用 W/mW/mV 比值抵消），级次 m 通常取 0 计算主值相位差 δ 与光程差 Δ。",
    "source": "GJB 1487-92 方法 111（式 16、式 17）",
    "slots": [
      {
        "slotId": "slot-wp-opd",
        "localVarId": "opd",
        "displaySymbol": "Δ",
        "kindId": "optical_path_diff",
        "definition": "波片光程差",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      },
      {
        "slotId": "slot-wp-delta",
        "localVarId": "delta_ph",
        "displaySymbol": "δ",
        "kindId": "angle",
        "definition": "波片相位延迟（主值 m=0）",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      },
      {
        "slotId": "slot-wp-lam",
        "localVarId": "lam",
        "displaySymbol": "λ",
        "kindId": "wavelength",
        "definition": "测试激光波长",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      },
      {
        "slotId": "slot-wp-ip",
        "localVarId": "i_par",
        "displaySymbol": "I₁₁",
        "kindId": "power",
        "objectRole": "wp_par",
        "definition": "光电接收器 11（平行偏振）输出光强",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      },
      {
        "slotId": "slot-wp-is",
        "localVarId": "i_perp",
        "displaySymbol": "I₉",
        "kindId": "power",
        "objectRole": "wp_perp",
        "definition": "光电接收器 9（垂直偏振）输出光强",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-wp-opd",
        "title": "由正交光强 I₁₁、I₉ 与波长 λ 计算波片光程差 Δ = (λ/2π)·arccos((I₁₁-I₉)/(I₁₁+I₉))",
        "targetSlotId": "slot-wp-opd",
        "inputSlotIds": [
          "slot-wp-lam",
          "slot-wp-ip",
          "slot-wp-is"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "(lam / (2 * pi)) * acos((i_par - i_perp) / (i_par + i_perp))",
        "guards": [
          "lam > 0",
          "i_par + i_perp > 0"
        ],
        "stepTemplates": [
          "① 由正交两路光强计算主值相位差 δ = arccos((I₁₁ - I₉) / (I₁₁ + I₉))",
          "② 换算光程差 Δ = (λ / 2π)·δ (m)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      },
      {
        "solveFormId": "sf-wp-delta",
        "title": "由正交光强 I₁₁、I₉ 计算波片相位延迟 δ = arccos((I₁₁-I₉)/(I₁₁+I₉))",
        "targetSlotId": "slot-wp-delta",
        "inputSlotIds": [
          "slot-wp-ip",
          "slot-wp-is"
        ],
        "constantIds": [],
        "rhs": "acos((i_par - i_perp) / (i_par + i_perp))",
        "guards": [
          "i_par + i_perp > 0"
        ],
        "stepTemplates": [
          "① 统一正交两路光强单位",
          "② 按 GJB 1487-92 式(16)计算主值相位延迟 δ (rad)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-wp-1",
        "solveFormId": "sf-wp-opd",
        "kind": "complete",
        "promptText": "按国军标测试 λ = 1064 nm 波片光程差，测得正交光强 I₁₁ = 60 mW、I₉ = 20 mW，求波片光程差 Δ。",
        "knownInputs": {
          "slot-wp-lam": {
            "value": 1064,
            "unitId": "nm"
          },
          "slot-wp-ip": {
            "value": 60,
            "unitId": "mW"
          },
          "slot-wp-is": {
            "value": 20,
            "unitId": "mW"
          }
        },
        "targetKindId": "optical_path_diff",
        "expectedValue": 1.7733333333333339e-7,
        "expectedUnitId": "m",
        "tolerance": 1e-9,
        "expectedStatus": "computable",
        "notes": "约 177.33 nm（λ/6）",
        "revisionId": "rev-formula-gjb-waveplate-opd-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-gjb-scattering-loss-1",
    "formulaId": "formula-gjb-scattering-loss",
    "versionNumber": 1,
    "status": "published",
    "title": "积分球法光学元件散射损耗（GJB 1487-92 方法 113）",
    "subject": "激光器件及测试技术",
    "displayTex": "S = \\frac{(I_B - I_A)\\cdot\\eta}{I_C}",
    "displayText": "散射损耗 S = (I_B - I_A) · η / I_C",
    "readOnlyReference": false,
    "examFocusWeight": 9,
    "examFocusTag": "国军标GJB1487·散射损耗",
    "keywords": [
      "散射损耗",
      "积分球",
      "硫酸钡",
      "标准样品",
      "空测背景",
      "GJB 1487",
      "方法113"
    ],
    "notes": "依据 GJB 1487-92 方法 113（式 19）：I_A 为空测背景光强，I_B 为放被测元件时光强，I_C 为放标准漫反射样品（如 MgO / BaSO₄）时光强，η 为标准样品已知散射损耗（分母为 I_C 不减 I_A）。积分球内须设两个光陷阱吸收镜面反射光与透射光。",
    "source": "GJB 1487-92 方法 113（式 19）",
    "slots": [
      {
        "slotId": "slot-scat-s",
        "localVarId": "s_loss",
        "displaySymbol": "S",
        "kindId": "dimensionless",
        "definition": "被测光学元件散射损耗",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-ia",
        "localVarId": "i_a",
        "displaySymbol": "I_A",
        "kindId": "power",
        "objectRole": "scat_bg",
        "definition": "空测背景光强",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-ib",
        "localVarId": "i_b",
        "displaySymbol": "I_B",
        "kindId": "power",
        "objectRole": "scat_sample",
        "definition": "被测元件光强",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-ic",
        "localVarId": "i_c",
        "displaySymbol": "I_C",
        "kindId": "power",
        "objectRole": "scat_std",
        "definition": "标准样品光强",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-va",
        "localVarId": "v_a",
        "displaySymbol": "I_A",
        "kindId": "voltage",
        "objectRole": "scat_bg",
        "definition": "空测背景探测电压",
        "canonicalUnitId": "V",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-vb",
        "localVarId": "v_b",
        "displaySymbol": "I_B",
        "kindId": "voltage",
        "objectRole": "scat_sample",
        "definition": "被测元件探测电压",
        "canonicalUnitId": "V",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-vc",
        "localVarId": "v_c",
        "displaySymbol": "I_C",
        "kindId": "voltage",
        "objectRole": "scat_std",
        "definition": "标准样品探测电压",
        "canonicalUnitId": "V",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "slotId": "slot-scat-eta",
        "localVarId": "eta_std",
        "displaySymbol": "η",
        "kindId": "dimensionless",
        "objectRole": "scat_std_loss",
        "definition": "标准样品标定散射损耗",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-scat-loss",
        "title": "积分球法计算散射损耗 S = (I_B - I_A)·η / I_C",
        "targetSlotId": "slot-scat-s",
        "inputSlotIds": [
          "slot-scat-ia",
          "slot-scat-ib",
          "slot-scat-ic",
          "slot-scat-eta"
        ],
        "constantIds": [],
        "rhs": "((i_b - i_a) * eta_std) / i_c",
        "guards": [
          "i_c > 0",
          "i_b >= i_a",
          "eta_std > 0"
        ],
        "stepTemplates": [
          "① 统一 I_A、I_B、I_C 光强单位与标样散射损耗 η",
          "② 按 GJB 1487-92 式(19)计算 S = (I_B - I_A)·η / I_C"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      },
      {
        "solveFormId": "sf-scat-loss-v",
        "title": "积分球法计算散射损耗（探测电压读数 mV/V）S = (I_B - I_A)·η / I_C",
        "targetSlotId": "slot-scat-s",
        "inputSlotIds": [
          "slot-scat-va",
          "slot-scat-vb",
          "slot-scat-vc",
          "slot-scat-eta"
        ],
        "constantIds": [],
        "rhs": "((v_b - v_a) * eta_std) / v_c",
        "guards": [
          "v_c > 0",
          "v_b >= v_a",
          "eta_std > 0"
        ],
        "stepTemplates": [
          "① 统一探测器电压读数 I_A、I_B、I_C (V) 与标样散射损耗 η/β",
          "② 按 GJB 1487-92 式(19)计算 S = (I_B - I_A)·η / I_C"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-scat-1",
        "solveFormId": "sf-scat-loss",
        "kind": "complete",
        "promptText": "采用积分球法测光学元件散射损耗，空测背景光强 I_A = 0.2 mW，被测元件光强 I_B = 2.6 mW，硫酸钡标准样品光强 I_C = 120 mW，标样散射损耗 η = 98%，求被测元件散射损耗 S。",
        "knownInputs": {
          "slot-scat-ia": {
            "value": 0.2,
            "unitId": "mW"
          },
          "slot-scat-ib": {
            "value": 2.6,
            "unitId": "mW"
          },
          "slot-scat-ic": {
            "value": 120,
            "unitId": "mW"
          },
          "slot-scat-eta": {
            "value": 98,
            "unitId": "%"
          }
        },
        "targetKindId": "dimensionless",
        "expectedValue": 0.0196,
        "expectedUnitId": "1",
        "tolerance": 0.0001,
        "expectedStatus": "computable",
        "notes": "约 0.0196 (1.96%)",
        "revisionId": "rev-formula-gjb-scattering-loss-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-capacitor-energy-1",
    "formulaId": "formula-laser-capacitor-energy",
    "versionNumber": 1,
    "status": "published",
    "title": "脉冲激光电源电容储能 (W = ½CU²)",
    "subject": "激光器件及测试技术",
    "displayTex": "W = \\frac{1}{2} C U^2",
    "displayText": "电容储能 W = 0.5 · C · U²",
    "readOnlyReference": false,
    "examFocusWeight": 8,
    "examFocusTag": "激光基础参量·电容储能",
    "keywords": [
      "电容储能",
      "储能电容",
      "充电电压",
      "脉冲电源",
      "电光效率"
    ],
    "notes": "脉冲固体激光器泵浦电源单次放电储能 W = ½CU²，注意将 μF 换算为 F（1 μF = 10⁻⁶ F）。",
    "source": "《激光器件及测试技术》激光基础参量",
    "slots": [
      {
        "slotId": "slot-cap-w",
        "localVarId": "w_cap",
        "displaySymbol": "W",
        "kindId": "energy",
        "definition": "单次电容储能",
        "canonicalUnitId": "J",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-capacitor-energy-1"
      },
      {
        "slotId": "slot-cap-c",
        "localVarId": "c_cap",
        "displaySymbol": "C",
        "kindId": "capacitance",
        "definition": "储能电容电容量",
        "canonicalUnitId": "F",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-capacitor-energy-1"
      },
      {
        "slotId": "slot-cap-u",
        "localVarId": "u_volt",
        "displaySymbol": "U",
        "kindId": "voltage",
        "definition": "电容充电电压",
        "canonicalUnitId": "V",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-capacitor-energy-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-cap-energy",
        "title": "由电容 C 与充电电压 U 求单次储能 W = 0.5·C·U²",
        "targetSlotId": "slot-cap-w",
        "inputSlotIds": [
          "slot-cap-c",
          "slot-cap-u"
        ],
        "constantIds": [],
        "rhs": "0.5 * c_cap * u_volt^2",
        "guards": [
          "c_cap > 0",
          "u_volt > 0"
        ],
        "stepTemplates": [
          "① 将电容 C 换算为 F、电压 U 换算为 V",
          "② 计算单次储能 W = 0.5·C·U² (J)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-capacitor-energy-1"
      },
      {
        "solveFormId": "sf-cap-voltage",
        "title": "由储能 W 与电容 C 反算充电电压 U = √(2W / C)",
        "targetSlotId": "slot-cap-u",
        "inputSlotIds": [
          "slot-cap-w",
          "slot-cap-c"
        ],
        "constantIds": [],
        "rhs": "sqrt(2 * w_cap / c_cap)",
        "guards": [
          "w_cap > 0",
          "c_cap > 0"
        ],
        "stepTemplates": [
          "① 统一储能 W (J) 与电容 C (F)",
          "② 计算充电电压 U = √(2W / C) (V)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-capacitor-energy-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-cap-1",
        "solveFormId": "sf-cap-energy",
        "kind": "complete",
        "promptText": "某脉冲固体激光器储能电容 C = 200 μF，充电电压 U = 1000 V，求单次电容储能 W。",
        "knownInputs": {
          "slot-cap-c": {
            "value": 200,
            "unitId": "uF"
          },
          "slot-cap-u": {
            "value": 1000,
            "unitId": "V"
          }
        },
        "targetKindId": "energy",
        "expectedValue": 100,
        "expectedUnitId": "J",
        "tolerance": 0.001,
        "expectedStatus": "computable",
        "notes": "W = 0.5 × 200×10⁻⁶ × 1000² = 100 J",
        "revisionId": "rev-formula-laser-capacitor-energy-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-linear-power-density-1",
    "formulaId": "formula-laser-linear-power-density",
    "versionNumber": 1,
    "status": "published",
    "title": "强激光线功率密度（P_L = P / D）",
    "subject": "激光器件及测试技术",
    "displayTex": "P_L = \\frac{P}{D}",
    "displayText": "线功率密度 P_L = P / D（工程常用 W/cm，SI 单位 W/m；1 W/cm = 100 W/m）",
    "readOnlyReference": false,
    "examFocusWeight": 9,
    "examFocusTag": "强激光工程表征·线功率密度",
    "keywords": [
      "线功率密度",
      "强激光",
      "线性外推",
      "光斑直径",
      "W/cm"
    ],
    "notes": "强激光连续/高能损伤表征参量：线功率密度等于激光功率 P 除以光斑直径 D（单位 W/cm），最大工程优势是可线性外推（由小光斑测试结果外推大光斑耐受能力）。",
    "source": "《激光器件测试技术》考前重点·激光基础参量",
    "slots": [
      {
        "slotId": "slot-lpd-val",
        "localVarId": "p_lin",
        "displaySymbol": "P_L",
        "kindId": "linear_power_density",
        "definition": "线功率密度",
        "canonicalUnitId": "W/m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-linear-power-density-1"
      },
      {
        "slotId": "slot-lpd-p",
        "localVarId": "p_pwr",
        "displaySymbol": "P",
        "kindId": "power",
        "definition": "激光输出功率",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-linear-power-density-1"
      },
      {
        "slotId": "slot-lpd-d",
        "localVarId": "d_spot",
        "displaySymbol": "D",
        "kindId": "diameter",
        "definition": "光斑直径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-linear-power-density-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-lpd-calc",
        "title": "由功率 P 与光斑直径 D 求线功率密度 P_L = P / D",
        "targetSlotId": "slot-lpd-val",
        "inputSlotIds": [
          "slot-lpd-p",
          "slot-lpd-d"
        ],
        "constantIds": [],
        "rhs": "p_pwr / d_spot",
        "guards": [
          "p_pwr > 0",
          "d_spot > 0"
        ],
        "stepTemplates": [
          "① 统一激光功率 P (W) 与光斑直径 D (m)",
          "② 计算线功率密度 P_L = P / D (W/m，除以 100 得 W/cm)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-linear-power-density-1"
      },
      {
        "solveFormId": "sf-lpd-to-p",
        "title": "由线功率密度 P_L 与光斑直径 D 反算功率 P = P_L · D",
        "targetSlotId": "slot-lpd-p",
        "inputSlotIds": [
          "slot-lpd-val",
          "slot-lpd-d"
        ],
        "constantIds": [],
        "rhs": "p_lin * d_spot",
        "guards": [
          "p_lin > 0",
          "d_spot > 0"
        ],
        "stepTemplates": [
          "① 统一 P_L (W/m) 与 D (m)",
          "② 计算功率 P = P_L · D (W)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-linear-power-density-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-lpd-1",
        "solveFormId": "sf-lpd-calc",
        "kind": "complete",
        "promptText": "某强激光平均输出功率 P = 10 kW，光斑直径 D = 2 cm，求强激光线功率密度 P_L。",
        "knownInputs": {
          "slot-lpd-p": {
            "value": 10,
            "unitId": "kW"
          },
          "slot-lpd-d": {
            "value": 2,
            "unitId": "cm"
          }
        },
        "targetKindId": "linear_power_density",
        "expectedValue": 500000,
        "expectedUnitId": "W/m",
        "tolerance": 0.001,
        "expectedStatus": "computable",
        "notes": "5 × 10⁵ W/m = 5000 W/cm",
        "revisionId": "rev-formula-laser-linear-power-density-1"
      }
    ]
  },
  {
    "revisionId": "rev-ref-surface-inspection-principles-1",
    "formulaId": "ref-surface-inspection-principles",
    "versionNumber": 1,
    "status": "published",
    "title": "表面疵病检测原理：目视、成像、散射与频谱",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{表面疵病：成像定位、散射积分及角分布、后焦面频谱}",
    "displayText": "成像定位疵病；散射能量积分评估程度，散射角分布辅助分类；后焦面记录衍射频谱",
    "readOnlyReference": true,
    "keywords": [
      "表面疵病",
      "目视评级",
      "目视",
      "检验员",
      "机器视觉",
      "自适应滤波",
      "滤波成像",
      "固定高通",
      "空间频率",
      "掠射照明",
      "掠射法",
      "物镜",
      "划痕",
      "散射能量分析",
      "散射光积分",
      "逐角度",
      "疵病坐标",
      "频谱分析",
      "傅里叶透镜",
      "后焦面"
    ],
    "notes": "【仅查阅 · 讲义 1.3】① 目视检验受个人经验、眼睛疲劳和主观判据影响。机器视觉采集数字图像，用统一的图像处理和判据减少人工差异。② 自适应滤波成像根据反射或透射光的频谱特征选择滤除低频部分，保留携带缺陷信息的高频成分，形成暗背景亮缺陷。③ 掠射成像时完好面的镜面反射避开物镜，缺陷的散射光进入物镜，暗场中出现亮缺陷。④ 散射能量积分用于估计疵病大小或危害程度，散射角度分布的形状可辅助辨别种类。整体积分无法定位单个疵病。⑤ 傅里叶透镜后焦面呈现疵病的衍射频谱；频谱受缺陷深层结构影响，表层面积需结合成像等其他证据判断。",
    "source": "《激光器件及测试技术》讲义 §1.3，印刷页 3–7",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-spectral-reflectance-monitoring-1",
    "formulaId": "ref-spectral-reflectance-monitoring",
    "versionNumber": 1,
    "status": "published",
    "title": "光谱与积分反射比、双光路背景校正及均匀性扫描",
    "subject": "激光器件及测试技术",
    "displayTex": "T,R=\\frac{(V_1-V_b)/(M_1-M_b)}{(V_0-V_b)/(M_0-M_b)}",
    "displayText": "接收与监视信号分别扣背景，每个工况先归一化，再取放样与空测的比值",
    "readOnlyReference": true,
    "keywords": [
      "积分反射比",
      "光谱反射比",
      "薄膜反射率",
      "光源光谱",
      "接收器",
      "V-W",
      "二次反射",
      "参考镜",
      "反射点",
      "双光路",
      "高透射比",
      "快门",
      "监视信号",
      "空测",
      "透反射率",
      "透反射均匀性",
      "二维扫描",
      "反射斑",
      "接收面",
      "组合接收端",
      "积分球"
    ],
    "notes": "【仅查阅 · 讲义 2.4–2.6】① 光谱反射比给出薄膜逐波长的反射能力；指定波段内的积分反射比按光源光谱与接收器响应加权。② V-W 二次反射要求参考与样品光路对称，参考镜两次反射落在同一点，光斑尺寸恒定，尽量维持探测几何一致并减少系统误差。③ 双光路试验先关闭快门测接收和监视两路背景。空测与放样均同步采集两路，分别扣除背景，接收量除以该工况的监视通道量进行归一化，最后取放样与空测的归一化量之比以抑制光源波动。④ 评估均匀性时在有效口径内做二维扫描，记录各位置的局部透射比或反射比并查看空间分布。⑤ 积分球壁的多次漫反射有匀化作用，可减小反射斑位置或形状变化与探测器面响应不均匀共同引入的误差。",
    "source": "《激光器件及测试技术》讲义 §2.4–2.6，印刷页 18–24",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-stokes-poincare-measurement-1",
    "formulaId": "ref-stokes-poincare-measurement",
    "versionNumber": 1,
    "status": "published",
    "title": "斯托克斯强度差、庞加莱球及偏振信号采样",
    "subject": "激光器件及测试技术",
    "displayTex": "\\mathbf{s}=(S_1,S_2,S_3)/S_0,\\quad \\lVert\\mathbf{s}\\rVert=\\mathrm{DOP}",
    "displayText": "斯托克斯归一化向量 s = (S₁,S₂,S₃)/S₀，长度等于偏振度",
    "readOnlyReference": true,
    "keywords": [
      "斯托克斯量",
      "斯托克斯向量",
      "Stokes",
      "S0",
      "总强度",
      "强度差",
      "庞加莱球",
      "归一化",
      "完全偏振",
      "部分偏振",
      "非偏振",
      "圆偏振态",
      "旋向",
      "赤道",
      "球心",
      "旋转波片",
      "逐次采样",
      "分振幅",
      "同步采样",
      "仪器矩阵"
    ],
    "notes": "【仅查阅 · 讲义 3.2.3–3.2.8】① S₀ 是总强度；S₁ 是水平与垂直线偏振的强度差；S₂ 是 +45° 与 −45° 线偏振的强度差；S₃ 是相反旋向的圆偏振强度差，正负取决于采用的旋向约定。② 归一化庞加莱球上，完全偏振点在球面，部分偏振点在球内且离开球心，完全非偏振在球心。从球心到该点的距离是偏振度。线偏振位于赤道，相反旋向圆偏振位于两极，其余球面点对应椭圆偏振。③ 旋转波片逐次采样，要求一次采集周期内偏振态基本稳定；分振幅法同时测量多通道，可减少时间错位，仍需标定各通道响应或仪器矩阵。",
    "source": "《激光器件及测试技术》讲义 §3.2.3–3.2.8，印刷页 28–39",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-lidt-diagnostics-comparability-1",
    "formulaId": "ref-lidt-diagnostics-comparability",
    "versionNumber": 1,
    "status": "published",
    "title": "激光损伤判据、靶面光束诊断与阈值可比条件",
    "subject": "激光器件及测试技术",
    "displayTex": "A_{\\mathrm{eff}}=Q/H_{\\max}",
    "displayText": "有效面积等于总脉冲能量与峰值能量密度的比值。阈值需结合时空参数及照射协议比较",
    "readOnlyReference": true,
    "keywords": [
      "表面损伤",
      "体损伤",
      "短时间闪光",
      "永久损伤",
      "损伤判据",
      "损伤概率",
      "未辐照",
      "点距",
      "重叠照射",
      "阈值报告",
      "薄膜损伤阈值",
      "抗损伤能力",
      "照射协议",
      "时空条件",
      "光束诊断",
      "靶面",
      "靶平面",
      "等效位置",
      "每发能量",
      "总能量",
      "二维分布",
      "峰值能量密度",
      "有效面积"
    ],
    "notes": "【仅查阅 · 讲义 4.3–4.5】① 表面损伤是试样表面特性的可检出永久性变化，体损伤发生在材料内部。瞬时闪光可作在线信号，需结合试后显微检查等确认永久损伤。② 1-on-1 在同一强度档选未辐照且充分分离的点，使样点近似独立。重叠照射或旧损伤会带入照射历史和累积效应。③ 比较阈值须核对波长、脉宽及波形、光斑尺寸和空间分布、照射协议、重复频率及每点脉冲数。④ 在靶面或其等效平面进行光束诊断，记录照射能量、时间分布和空间分布。总脉冲能量是能量密度对靶面的二维积分；相同总能量可能对应不同峰值。有效面积定义为总脉冲能量与峰值能量密度的比值。",
    "source": "《激光器件及测试技术》讲义 §4.3–4.5，印刷页 51–61",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-calorimetry-response-and-loss-1",
    "formulaId": "ref-calorimetry-response-and-loss",
    "versionNumber": 1,
    "status": "published",
    "title": "量热计的电热等效、流水式热平衡与损耗来源",
    "subject": "激光器件及测试技术",
    "displayTex": "P=\\dot{m}c_p(T_{\\mathrm{out}}-T_{\\mathrm{in}})",
    "displayText": "稳态流水式量热采用质量流量、比热与进出口温差换算吸收功率",
    "readOnlyReference": true,
    "keywords": [
      "绝对辐射计",
      "电热等效",
      "电热等效校准",
      "光加热",
      "电加热",
      "热分布",
      "流水式功率计",
      "出口水温",
      "入口",
      "水流量",
      "温差",
      "热平衡",
      "吸收腔",
      "量热计",
      "温升",
      "环境换热",
      "光逸出",
      "热损失"
    ],
    "notes": "【仅查阅 · 讲义 7.1、8.2–8.4】① 电热等效以已知电功率或电能产生的温升或温度响应与光加热相比。光加热与电加热的空间分布、传热路径和热损失不一致会产生等效偏差。② 流水式功率计在热平衡稳态读取入口和出口温差，并测水流量、采用对应的水比热容。温差乘质量流量与比热得到水带走的热功率。③ 环境换热是吸收的能量经传导、对流或热辐射流失；光逸出是未吸收的光经反射或散射逃逸。两项都会使依据温升估计的入射能量偏低。",
    "source": "《激光器件及测试技术》讲义 §7.1、§8.2–8.4，印刷页 119–149",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-near-field-quality-metrics-1",
    "formulaId": "ref-near-field-quality-metrics",
    "versionNumber": 1,
    "status": "published",
    "title": "近场均匀度、光强对比度、波前 RMS、GRMS 与 PSD",
    "subject": "激光器件及测试技术",
    "displayTex": "U=I_{\\mathrm{avg}}/I_{\\max},\\quad C=\\sigma_I/I_{\\mathrm{avg}}",
    "displayText": "均匀度 U = 平均光强/最大光强，光强对比度 C = 光强均方根起伏/平均光强",
    "readOnlyReference": true,
    "keywords": [
      "近场",
      "近场图像",
      "近场测试",
      "光强均匀度",
      "光斑均匀度",
      "光强对比度",
      "平均光强",
      "平均亮度",
      "最大光强",
      "热点",
      "有效口径",
      "裁剪",
      "统计区域",
      "波前误差",
      "波前RMS",
      "GRMS",
      "梯度均方根",
      "主瓣",
      "近场PSD",
      "固定空间周期"
    ],
    "notes": "【仅查阅 · 讲义 9.1】① 均匀度是平均光强与最大光强的比值，热点抬高最大光强而平均值近似固定时，均匀度下降。② 光强对比度以平均光强归一化光强的均方根起伏，减小整体亮度尺度的影响。对比度越小，光强越均匀。③ 测试之间应统一有效口径和统计区域。裁剪改变参与统计的像素，进而改变平均、最大值和起伏。④ 波前 RMS 表征起伏幅度；GRMS 是波前梯度或斜率的均方根，补充局部倾斜及其与聚焦主瓣的关系。⑤ PSD 展示波前起伏随空间频率的分布，固定空间周期的误差在相应特征频率处形成谱峰。",
    "source": "《激光器件及测试技术》讲义 §9.1，印刷页 152–153",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-beam-propagation-measurement-1",
    "formulaId": "ref-beam-propagation-measurement",
    "versionNumber": 1,
    "status": "published",
    "title": "光束传播拟合：理想扩束、双主轴和远近采样点",
    "subject": "激光器件及测试技术",
    "displayTex": "d^2(z)=d_0^2+\\Theta^2(z-z_0)^2",
    "displayText": "束宽平方拟合的最低点约束束腰尺寸和位置，远处的增长趋势约束远场发散角",
    "readOnlyReference": true,
    "keywords": [
      "本征光束质量",
      "扩束",
      "理想扩束",
      "远场发散角",
      "束径",
      "椭圆光束",
      "像散",
      "主轴",
      "平均束径",
      "M²",
      "BPP",
      "束宽平方",
      "束腰位置",
      "轴向多个位置",
      "双曲线拟合",
      "较远的点",
      "ABC拟合",
      "直径平方",
      "GB/T 15175",
      "印刷式",
      "式(22)",
      "分母"
    ],
    "notes": "【仅查阅 · 讲义 9.2–9.3】① 同一波长下理想无截断扩束使束径增大、远场发散角减小，束腰半径和发散半角的乘积 BPP 保持不变，M² 也保持不变。② 椭圆或像散光束沿两个主轴分别测束宽并拟合，报告各轴的束腰位置、束腰尺寸、发散角及 M²。③ 用轴向束宽平方拟合时，束腰附近点主要约束曲线最小值和对应的束腰位置。远处点主要约束二次项并确定远场发散角；两处均应有测量点。④ GB/T 15175 式（17）拟合光束直径平方。和式（20）的直径/全发散角定义联立，得 M² = π√(AC−B²/4)/(4λ)，分母的 4 在印刷式（22）中缺失，直接代入会得到定义式结果的四倍。若用半径和半角，束宽拟合系数和发散角也要按该约定换算。",
    "source": "《激光器件及测试技术》讲义 §9.2–9.3，印刷页 153–157；GB_T 15175-2012_固体激光器主要参数测量方法.pdf，PDF p14–15 式（17）–（22）",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-electrical-pulse-measurement-1",
    "formulaId": "ref-electrical-pulse-measurement",
    "versionNumber": 1,
    "status": "published",
    "title": "纳秒脉冲的示波器测量、半高全宽和重复频率",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{脉冲 FWHM} = t_2-t_1,\\quad f_{\\mathrm{rep}} = 1/T",
    "displayText": "脉冲半高全宽 FWHM = t₂ − t₁；重复频率 f_rep = 1/T",
    "readOnlyReference": true,
    "keywords": [
      "纳秒激光",
      "纳秒脉冲",
      "脉冲波形",
      "电学测量链",
      "高速光电探测器",
      "光电探头",
      "示波器",
      "脉冲全宽",
      "半高全宽",
      "半峰全宽",
      "FWHM",
      "脉宽",
      "直流偏置",
      "基线",
      "上升沿",
      "下降沿",
      "响应过慢",
      "带宽",
      "阻抗匹配",
      "高速端接",
      "重复频率",
      "相邻脉冲",
      "时间间隔"
    ],
    "notes": "【仅查阅 · GB/T 41572-2022 与板书重点14】① 高速光电探测器将光脉冲转为电信号，示波器记录时域波形。相邻脉冲同一特征点的时间间隔为周期 T，重复频率 f_rep = 1/T。② 先取脉冲前的基线，再从基线到峰值取半峰高；半高全宽是上升沿与下降沿穿过该半高电平的时间差。③ 测量链带宽不足、探测器或示波器响应过慢通常导致波形展宽，测得的脉宽偏大。两者带宽都应适合待测脉冲。④ 高速传输线和仪器端接应匹配，常见为 50 Ω，可抑制反射与振铃。",
    "source": "GB/T 41572-2022 与《激光器件及测试技术》板书串讲重点14",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-bpp-gaussian-reference-1",
    "formulaId": "ref-bpp-gaussian-reference",
    "versionNumber": 1,
    "status": "published",
    "title": "束腰半径、发散半角与理想高斯光束 M² 基准",
    "subject": "激光器件及测试技术",
    "displayTex": "\\mathrm{BPP}=\\omega_0\\theta=\\frac{d_0\\Theta}{4},\\quad M^2=\\frac{\\pi\\,\\mathrm{BPP}}{\\lambda},\\quad K=1/M^2",
    "displayText": "BPP = ω₀θ = d₀Θ/4；M² = π·BPP/λ；K = 1/M²",
    "readOnlyReference": true,
    "keywords": [
      "光束参数积",
      "BPP",
      "束腰半径",
      "束腰直径",
      "远场全角",
      "半角发散角",
      "远场发散角",
      "光束质量因子",
      "质量因子",
      "光束传输因子",
      "理想高斯",
      "理想基模",
      "TEM00",
      "M²",
      "M2",
      "衍射极限"
    ],
    "notes": "【仅查阅 · 讲义 9.3 与 GB/T 15175-2012】① BPP 是束腰半径 ω₀ 与远场半角发散角 θ 的乘积，常用 mm·mrad。若给束腰直径 d₀ 和全角 Θ，两者各除以 2，因此 BPP = d₀Θ/4。② 理想基模高斯光束（TEM00）有 BPP = λ/π 和 M² = 1。实际光束的 M² 是其 BPP 与同波长理想高斯光束 BPP 的比值，即 M² = π·BPP/λ；越接近 1，越接近衍射极限。不同波长的理想 BPP 不同，比较接近衍射极限的程度时应比较 M²。③ 光束传输因子 K 是 M² 的倒数。",
    "source": "《激光器件及测试技术》讲义第9章 9.3；GB/T 15175-2012",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-uncertainty-evaluation-1",
    "formulaId": "ref-uncertainty-evaluation",
    "versionNumber": 1,
    "status": "published",
    "title": "A 类与 B 类标准不确定度、合成与扩展",
    "subject": "激光器件及测试技术",
    "displayTex": "u_A=s/\\sqrt{n},\\quad u_c=\\sqrt{\\sum_i(c_i u_i)^2},\\quad U=k u_c",
    "displayText": "A 类用重复观测统计；B 类可用校准证书；独立分量平方和开根；U = k·u_c",
    "readOnlyReference": true,
    "keywords": [
      "不确定度评定",
      "不确定度分量",
      "标准不确定度",
      "合成标准不确定度",
      "扩展不确定度",
      "A 类",
      "B 类",
      "重复观测",
      "重复测量",
      "功率读数",
      "校准证书",
      "包含因子",
      "独立来源",
      "方差相加",
      "灵敏系数"
    ],
    "notes": "【仅查阅 · JJF 1059.1-2012】① A 类采用统计分析，例如用重复观测的样本标准差 s 除以 √n 评定平均值的标准不确定度。B 类利用其他信息，例如功率计校准证书、仪器分辨率。若证书只给扩展不确定度 U 和包含因子 k，先除以证书给的 k 得到标准不确定度 U/k。② 各输入分量不相关时，先用灵敏系数将每项换算为输出量的贡献，再将各项方差相加，最终取平方根得到合成标准不确定度 u_c。贡献相关时还需考虑协方差。③ 扩展不确定度 U = k·u_c，k 为包含因子。",
    "source": "JJF 1059.1-2012《测量不确定度评定与表示》",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-pulse-energy-power-definitions-1",
    "formulaId": "ref-pulse-energy-power-definitions",
    "versionNumber": 1,
    "status": "published",
    "title": "平均功率、单脉冲能量和峰值功率的关系",
    "subject": "激光器件及测试技术",
    "displayTex": "P_{\\mathrm{avg}}=E_p f_{\\mathrm{rep}},\\quad E_p=\\int P(t)\\,\\mathrm{d}t",
    "displayText": "平均功率 = 单脉冲能量 × 重复频率；矩形脉冲峰值功率 = 单脉冲能量 ÷ 持续时间",
    "readOnlyReference": true,
    "keywords": [
      "平均功率",
      "单脉冲能量",
      "重复频率",
      "等能脉冲列",
      "矩形脉冲",
      "持续时间",
      "半高全宽",
      "峰值功率",
      "时域波形",
      "脉冲形状",
      "E/τ"
    ],
    "notes": "【仅查阅 · GB/T 41572-2022 与考前串讲】对稳定的等能脉冲列，平均功率 P_avg = E_p·f_rep，E_p 为单脉冲能量，f_rep 为重复频率。单脉冲能量是瞬时功率对时间的积分。矩形脉冲在持续时间 τ 内功率恒定，峰值功率正好等于 E_p/τ。对于其他波形，给定能量与半高全宽仍需知道脉冲形状或形状因子；若给的是积分定义的有效脉宽，也可用能量除以该有效脉宽。",
    "source": "GB/T 41572-2022 与《激光器件及测试技术》考前重点二、1",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  }
];

export const UPDATED_REVISIONS: FormulaRevision[] = [
  {
    "revisionId": "rev-formula-laser-m2-factor-1",
    "formulaId": "formula-laser-m2-factor",
    "versionNumber": 1,
    "status": "published",
    "title": "光束质量因子 M² (GB/T 15175-2012)",
    "subject": "激光器件及测试技术",
    "displayTex": "M^2 = \\frac{\\pi d_0 \\theta_{\\text{half}}}{2\\lambda} = \\frac{\\pi d_0 \\Theta_{\\text{full}}}{4\\lambda} = \\frac{\\pi \\omega_0 \\theta_{\\text{half}}}{\\lambda}",
    "displayText": "M² = π·d₀·θ(半角) / (2λ) = π·d₀·Θ(全角) / (4λ)",
    "readOnlyReference": false,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点15·光束质量M²",
    "keywords": [
      "M2",
      "M²",
      "光束质量因子",
      "光束传输因子",
      "束腰直径",
      "发散角",
      "半角",
      "全角",
      "GB/T 15175"
    ],
    "notes": "务必区分发散角是半角 θ 还是全角 Θ（Θ = 2θ），以及束腰给出的是直径 d₀ 还是半径 ω₀（d₀ = 2ω₀）。理论基模高斯光束 M² = 1；沿轴多位置测量 d²(z) = A + Bz + Cz² 做双曲线最小二乘拟合可一次反演 z₀、d₀、Θ、M² 及瑞利长度。",
    "source": "《激光器件及测试技术》9.3 / GB/T 15175-2012",
    "slots": [
      {
        "slotId": "slot-m2-val",
        "localVarId": "m2",
        "displaySymbol": "M²",
        "kindId": "m2_factor",
        "definition": "光束质量因子",
        "canonicalUnitId": "1",
        "domain": {
          "min": 1,
          "minInclusive": true
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "slotId": "slot-m2-d0",
        "localVarId": "d0",
        "displaySymbol": "d₀",
        "kindId": "diameter",
        "definition": "束腰直径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "slotId": "slot-m2-w0",
        "localVarId": "w0",
        "displaySymbol": "ω₀",
        "kindId": "radius",
        "definition": "束腰半径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "slotId": "slot-m2-theta",
        "localVarId": "theta",
        "displaySymbol": "θ",
        "kindId": "angle",
        "definition": "远场半角发散角",
        "objectRole": "half_angle",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "slotId": "slot-m2-theta-full",
        "localVarId": "theta_full",
        "displaySymbol": "Θ",
        "kindId": "angle",
        "definition": "远场全角发散角",
        "objectRole": "full_angle",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "slotId": "slot-m2-lambda",
        "localVarId": "w",
        "displaySymbol": "λ",
        "kindId": "wavelength",
        "definition": "激光波长",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "slotId": "slot-m2-k",
        "localVarId": "k_fac",
        "displaySymbol": "K",
        "kindId": "dimensionless",
        "definition": "光束传输因子 K = 1/M²",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "max": 1,
          "minInclusive": false,
          "maxInclusive": true
        },
        "revisionId": "rev-formula-laser-m2-factor-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-m2-half-diam",
        "title": "已知束腰直径 d₀ 与半角发散角 θ：M² = π·d₀·θ / (2λ)",
        "targetSlotId": "slot-m2-val",
        "inputSlotIds": [
          "slot-m2-d0",
          "slot-m2-theta",
          "slot-m2-lambda"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "pi * d0 * theta / (2 * w)",
        "guards": [
          "d0 > 0",
          "theta > 0",
          "w > 0"
        ],
        "stepTemplates": [
          "确认已知量为束腰直径 d₀ 与半角发散角 θ，选用 M² = π·d₀·θ / (2λ)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-full-diam",
        "title": "已知束腰直径 d₀ 与全角发散角 Θ：M² = π·d₀·Θ / (4λ)",
        "targetSlotId": "slot-m2-val",
        "inputSlotIds": [
          "slot-m2-d0",
          "slot-m2-theta-full",
          "slot-m2-lambda"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "pi * d0 * theta_full / (4 * w)",
        "guards": [
          "d0 > 0",
          "theta_full > 0",
          "w > 0"
        ],
        "stepTemplates": [
          "确认已知量为远场全角发散角 Θ（Θ = 2θ），选用全角公式 M² = π·d₀·Θ / (4λ)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-half-radius",
        "title": "已知束腰半径 ω₀ 与半角发散角 θ：M² = π·ω₀·θ / λ",
        "targetSlotId": "slot-m2-val",
        "inputSlotIds": [
          "slot-m2-w0",
          "slot-m2-theta",
          "slot-m2-lambda"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "pi * w0 * theta / w",
        "guards": [
          "w0 > 0",
          "theta > 0",
          "w > 0"
        ],
        "stepTemplates": [
          "由 BPP = ω₀·θ 与基模衍射极限 λ/π，得 M² = π·ω₀·θ / λ"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-k-factor",
        "title": "由束腰直径 d₀、半角发散角 θ 与波长 λ 求光束传输因子 K = 1/M²",
        "targetSlotId": "slot-m2-k",
        "inputSlotIds": [
          "slot-m2-d0",
          "slot-m2-theta",
          "slot-m2-lambda"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "2 * w / (pi * d0 * theta)",
        "guards": [
          "d0 > 0",
          "theta > 0",
          "w > 0"
        ],
        "stepTemplates": [
          "光束传输因子 K = 1/M² = 2λ / (π·d₀·θ)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-k-factor-full",
        "title": "由束腰直径 d₀、全角发散角 Θ 与波长 λ 求光束传输因子 K = 1/M²",
        "targetSlotId": "slot-m2-k",
        "inputSlotIds": [
          "slot-m2-d0",
          "slot-m2-theta-full",
          "slot-m2-lambda"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "4 * w / (pi * d0 * theta_full)",
        "guards": [
          "d0 > 0",
          "theta_full > 0",
          "w > 0"
        ],
        "stepTemplates": [
          "因已知全角发散角 Θ，K = 1/M² = 4λ / (π·d₀·Θ)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-to-theta-full",
        "title": "由 M²、波长 λ 与束腰直径 d₀ 反求远场全角发散角 Θ = 4·M²·λ / (π·d₀)",
        "targetSlotId": "slot-m2-theta-full",
        "inputSlotIds": [
          "slot-m2-val",
          "slot-m2-lambda",
          "slot-m2-d0"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "4 * m2 * w / (pi * d0)",
        "guards": [
          "m2 >= 1",
          "w > 0",
          "d0 > 0"
        ],
        "stepTemplates": [
          "① 统一各长度至 m",
          "② 反求远场全角发散角 Θ = 4·M²·λ / (π·d₀) (rad)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-to-theta-half",
        "title": "由 M²、波长 λ 与束腰直径 d₀ 反求远场半角发散角 θ = 2·M²·λ / (π·d₀)",
        "targetSlotId": "slot-m2-theta",
        "inputSlotIds": [
          "slot-m2-val",
          "slot-m2-lambda",
          "slot-m2-d0"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "2 * m2 * w / (pi * d0)",
        "guards": [
          "m2 >= 1",
          "w > 0",
          "d0 > 0"
        ],
        "stepTemplates": [
          "① 反求远场半角发散角 θ = 2·M²·λ / (π·d₀) (rad)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-to-theta-half-w0",
        "title": "由 M²、波长 λ 与束腰半径 ω₀ 反求远场半角发散角 θ = M²·λ / (π·ω₀)",
        "targetSlotId": "slot-m2-theta",
        "inputSlotIds": [
          "slot-m2-val",
          "slot-m2-lambda",
          "slot-m2-w0"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "m2 * w / (pi * w0)",
        "guards": [
          "m2 >= 1",
          "w > 0",
          "w0 > 0"
        ],
        "stepTemplates": [
          "① 统一波长 λ 与束腰半径 ω₀ 至 m",
          "② 反求远场半角发散角 θ = M²·λ / (π·ω₀) (rad)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-to-d0-half",
        "title": "由 M²、波长 λ 与半角发散角 θ 反求束腰直径 d₀ = 2·M²·λ / (π·θ)",
        "targetSlotId": "slot-m2-d0",
        "inputSlotIds": [
          "slot-m2-val",
          "slot-m2-lambda",
          "slot-m2-theta"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "2 * m2 * w / (pi * theta)",
        "guards": [
          "m2 >= 1",
          "w > 0",
          "theta > 0"
        ],
        "stepTemplates": [
          "① 换算 θ (rad) 与 λ (m)",
          "② 反求束腰直径 d₀ = 2·M²·λ / (π·θ) (m)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      },
      {
        "solveFormId": "sf-m2-to-d0-full",
        "title": "由 M²、波长 λ 与全角发散角 Θ 反求束腰直径 d₀ = 4·M²·λ / (π·Θ)",
        "targetSlotId": "slot-m2-d0",
        "inputSlotIds": [
          "slot-m2-val",
          "slot-m2-lambda",
          "slot-m2-theta-full"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "4 * m2 * w / (pi * theta_full)",
        "guards": [
          "m2 >= 1",
          "w > 0",
          "theta_full > 0"
        ],
        "stepTemplates": [
          "① 换算全角 Θ (rad) 与 λ (m)",
          "② 反求束腰直径 d₀ = 4·M²·λ / (π·Θ) (m)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-m2-factor-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-m2-exam",
        "solveFormId": "sf-m2-half-diam",
        "kind": "complete",
        "promptText": "波长 λ=0.63 μm，束腰直径 d₀=1 mm，半角发散角 θ=1.5 mrad，计算 M²。",
        "knownInputs": {
          "slot-m2-lambda": {
            "value": 0.63,
            "unitId": "um"
          },
          "slot-m2-d0": {
            "value": 1,
            "unitId": "mm"
          },
          "slot-m2-theta": {
            "value": 1.5,
            "unitId": "mrad"
          }
        },
        "targetKindId": "m2_factor",
        "expectedValue": 3.739991254273564,
        "expectedUnitId": "1",
        "tolerance": 0.001,
        "expectedStatus": "computable",
        "notes": "M² ≈ 3.740",
        "revisionId": "rev-formula-laser-m2-factor-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-irradiance-1",
    "formulaId": "formula-laser-irradiance",
    "versionNumber": 1,
    "status": "published",
    "title": "圆形光束平均辐照度（功率密度）",
    "subject": "激光器件及测试技术",
    "displayTex": "E = \\frac{P}{A} = \\frac{4 P}{\\pi d^2}",
    "displayText": "E = P / A = 4·P / (π·d²)",
    "readOnlyReference": false,
    "keywords": [
      "功率密度",
      "辐照度",
      "光束直径",
      "平均功率",
      "连续激光"
    ],
    "notes": "用于计算圆形光斑的功率密度，常作为激光安全评估与护目镜 OD 计算的前置量。",
    "source": "《激光器件及测试技术》第10章",
    "slots": [
      {
        "slotId": "slot-irr-e",
        "localVarId": "e",
        "displaySymbol": "E",
        "kindId": "irradiance",
        "definition": "功率密度/辐照度",
        "canonicalUnitId": "W/m^2",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "slotId": "slot-irr-p",
        "localVarId": "p",
        "displaySymbol": "P",
        "kindId": "power",
        "definition": "平均功率",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "slotId": "slot-irr-d",
        "localVarId": "d",
        "displaySymbol": "d",
        "kindId": "diameter",
        "definition": "光束直径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "slotId": "slot-irr-d865",
        "localVarId": "d865",
        "displaySymbol": "d86.5",
        "kindId": "diameter",
        "objectRole": "d865",
        "definition": "高斯光束 1/e² (86.5%) 直径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "slotId": "slot-irr-a",
        "localVarId": "a_eff",
        "displaySymbol": "A",
        "kindId": "area",
        "definition": "有效光斑面积",
        "canonicalUnitId": "m^2",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-irradiance-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-irr-pd",
        "title": "由功率 P 与光束直径 d 求功率密度 E",
        "targetSlotId": "slot-irr-e",
        "inputSlotIds": [
          "slot-irr-p",
          "slot-irr-d"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "4 * p / (pi * d^2)",
        "guards": [
          "d > 0"
        ],
        "stepTemplates": [
          "① 圆形光斑面积 A = πd²/4",
          "② 计算 E = 4P / (πd²) (W/m²)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "solveFormId": "sf-irr-gd865",
        "title": "高斯光束 1/e² 直径求峰值功率密度 E_peak = 8·P / (π·d86.5²)",
        "targetSlotId": "slot-irr-e",
        "inputSlotIds": [
          "slot-irr-p",
          "slot-irr-d865"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "8 * p / (pi * d865^2)",
        "guards": [
          "d865 > 0"
        ],
        "stepTemplates": [
          "① 高斯光束等效面积 A_eff = πd86.5²/8",
          "② 计算峰值功率密度 E = 8P / (πd86.5²) (W/m²)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "solveFormId": "sf-irr-pa",
        "title": "由功率 P 与有效光斑面积 A 求功率密度 E = P / A",
        "targetSlotId": "slot-irr-e",
        "inputSlotIds": [
          "slot-irr-p",
          "slot-irr-a"
        ],
        "constantIds": [],
        "rhs": "p / a_eff",
        "guards": [
          "a_eff > 0"
        ],
        "stepTemplates": [
          "① 统一功率 P (W) 与光斑面积 A (m²)",
          "② 计算 E = P / A (W/m²)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "solveFormId": "sf-irr-to-p",
        "title": "由平均辐照度 E 与光斑直径 d 反求激光功率 P = E · π·d² / 4",
        "targetSlotId": "slot-irr-p",
        "inputSlotIds": [
          "slot-irr-e",
          "slot-irr-d"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "e * pi * d^2 / 4",
        "guards": [
          "e > 0",
          "d > 0"
        ],
        "stepTemplates": [
          "① 统一辐照度 E (W/m²) 与直径 d (m)",
          "② 计算功率 P = E · πd² / 4"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-irradiance-1"
      },
      {
        "solveFormId": "sf-irr-to-d",
        "title": "由激光功率 P 与平均辐照度 E 反求光斑直径 d = √(4·P / (π·E))",
        "targetSlotId": "slot-irr-d",
        "inputSlotIds": [
          "slot-irr-p",
          "slot-irr-e"
        ],
        "constantIds": [
          "const-pi"
        ],
        "rhs": "sqrt(4 * p / (pi * e))",
        "guards": [
          "p > 0",
          "e > 0"
        ],
        "stepTemplates": [
          "① 统一 P (W) 与 E (W/m²)",
          "② 计算 d = √(4P / (πE))"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-irradiance-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-irr-355",
        "solveFormId": "sf-irr-pd",
        "kind": "complete",
        "promptText": "光束直径 3 mm，平均功率 3 W，求辐照度 E。",
        "knownInputs": {
          "slot-irr-p": {
            "value": 3,
            "unitId": "W"
          },
          "slot-irr-d": {
            "value": 3,
            "unitId": "mm"
          }
        },
        "targetKindId": "irradiance",
        "expectedValue": 424413.18157838756,
        "expectedUnitId": "W/m^2",
        "tolerance": 100,
        "expectedStatus": "computable",
        "notes": "E ≈ 4.244 × 10^5 W/m² ≈ 42.44 W/cm²",
        "revisionId": "rev-formula-laser-irradiance-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-crds-reflectivity-1",
    "formulaId": "formula-laser-crds-reflectivity",
    "versionNumber": 1,
    "status": "published",
    "title": "光腔衰荡法 (CRDS) 测高反射镜反射率 (讲义 2.4.7)",
    "subject": "激光器件及测试技术",
    "displayTex": "R = 1 - \\frac{L}{c \\tau},\\quad \\tau = \\frac{L}{c(1 - R)}",
    "displayText": "R = 1 - L / (c·τ)；单镜损耗 1 - R = L / (c·τ)；衰荡时间 τ = L / [c·(1 - R)]",
    "readOnlyReference": false,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点7·CRDS测透反射率",
    "keywords": [
      "光腔衰荡法",
      "CRDS",
      "衰荡时间",
      "高反射率",
      "腔长",
      "腔镜损耗",
      "单镜总损耗",
      "讲义2.4.7"
    ],
    "notes": "测量高反射率镜片 (> 99.9%) 的高灵敏方法；真空直腔单程腔长 L 下，衰荡时间 τ 与单镜平均损耗 (1 - R) 成反比。",
    "source": "《激光器件及测试技术》2.4.7 光腔衰荡法",
    "slots": [
      {
        "slotId": "slot-crds-r",
        "localVarId": "r_mir",
        "displaySymbol": "R",
        "kindId": "dimensionless",
        "definition": "腔镜平均反射率",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "max": 1,
          "minInclusive": true,
          "maxInclusive": true
        },
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "slotId": "slot-crds-loss",
        "localVarId": "loss_mir",
        "displaySymbol": "1-R",
        "kindId": "dimensionless",
        "objectRole": "loss",
        "definition": "单镜总损耗 (ppm 级)",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "max": 1,
          "minInclusive": true,
          "maxInclusive": true
        },
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "slotId": "slot-crds-l",
        "localVarId": "l_cav",
        "displaySymbol": "L",
        "kindId": "distance",
        "definition": "谐振腔长",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "slotId": "slot-crds-tau",
        "localVarId": "tau",
        "displaySymbol": "τ",
        "kindId": "time",
        "objectRole": "ringdown",
        "definition": "光腔衰荡时间",
        "canonicalUnitId": "s",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "slotId": "slot-crds-tau0",
        "localVarId": "tau_0",
        "displaySymbol": "τ₀",
        "kindId": "time",
        "objectRole": "ringdown_empty",
        "definition": "空腔衰荡时间",
        "canonicalUnitId": "s",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "slotId": "slot-crds-tau-sample",
        "localVarId": "tau_s",
        "displaySymbol": "τ",
        "kindId": "time",
        "objectRole": "ringdown_sample",
        "definition": "放入待测镜后衰荡时间",
        "canonicalUnitId": "s",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-crds-sample-r",
        "title": "由腔长 L、空腔衰荡时间 τ₀ 与放入待测镜后衰荡时间 τ 求待测高反镜反射率 R = 1 - (L/c)(1/τ - 1/τ₀)",
        "targetSlotId": "slot-crds-r",
        "inputSlotIds": [
          "slot-crds-l",
          "slot-crds-tau0",
          "slot-crds-tau-sample"
        ],
        "constantIds": [
          "const-c"
        ],
        "rhs": "1 - (l_cav / c) * (1 / tau_s - 1 / tau_0)",
        "guards": [
          "l_cav > 0",
          "tau_0 > tau_s",
          "tau_s > 0"
        ],
        "stepTemplates": [
          "① 统一腔长 L (m)、空腔衰荡时间 τ₀ (s) 与有样衰荡时间 τ (s)",
          "② 计算待测镜附加单程损耗 (L/c)(1/τ - 1/τ₀)，得反射率 R = 1 - (L/c)(1/τ - 1/τ₀)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "solveFormId": "sf-crds-r",
        "title": "由腔长 L 与衰荡时间 τ 求高反镜反射率 R = 1 - L/(c·τ)",
        "targetSlotId": "slot-crds-r",
        "inputSlotIds": [
          "slot-crds-l",
          "slot-crds-tau"
        ],
        "constantIds": [
          "const-c"
        ],
        "rhs": "1 - l_cav / (c * tau)",
        "guards": [
          "l_cav > 0",
          "tau > l_cav / c"
        ],
        "stepTemplates": [
          "① 统一腔长 L (m) 与衰荡时间 τ (s)",
          "② 计算单程损耗 L/(cτ)，进而求高反镜反射率 R = 1 - L/(cτ)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "solveFormId": "sf-crds-loss",
        "title": "由腔长 L 与衰荡时间 τ 求单镜总损耗 1 - R = L / (c·τ)",
        "targetSlotId": "slot-crds-loss",
        "inputSlotIds": [
          "slot-crds-l",
          "slot-crds-tau"
        ],
        "constantIds": [
          "const-c"
        ],
        "rhs": "l_cav / (c * tau)",
        "guards": [
          "l_cav > 0",
          "tau > l_cav / c"
        ],
        "stepTemplates": [
          "① 统一腔长 L (m) 与衰荡时间 τ (s)",
          "② 单镜损耗 1 - R = L / (c·τ)（乘 10⁶ 折合 ppm）"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      },
      {
        "solveFormId": "sf-crds-tau",
        "title": "已知腔长 L 与腔镜反射率 R 估算衰荡时间 τ = L / [c·(1 - R)]",
        "targetSlotId": "slot-crds-tau",
        "inputSlotIds": [
          "slot-crds-l",
          "slot-crds-r"
        ],
        "constantIds": [
          "const-c"
        ],
        "rhs": "l_cav / (c * (1 - r_mir))",
        "guards": [
          "l_cav > 0",
          "r_mir < 1"
        ],
        "stepTemplates": [
          "① 计算单程相对损耗 1 - R",
          "② 计算衰荡时间 τ = L / [c·(1 - R)]"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-crds-1",
        "solveFormId": "sf-crds-r",
        "kind": "complete",
        "promptText": "直腔光腔衰荡测试，腔长 L = 0.6 m，测得衰荡时间 τ = 20 μs，求腔镜反射率 R。",
        "knownInputs": {
          "slot-crds-l": {
            "value": 0.6,
            "unitId": "m"
          },
          "slot-crds-tau": {
            "value": 20,
            "unitId": "us"
          }
        },
        "targetKindId": "dimensionless",
        "expectedValue": 0.9998999307714406,
        "expectedUnitId": "1",
        "tolerance": 0.000001,
        "expectedStatus": "computable",
        "notes": "R ≈ 0.999900 (99.99%)",
        "revisionId": "rev-formula-laser-crds-reflectivity-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-pib-1",
    "formulaId": "formula-laser-pib",
    "versionNumber": 1,
    "status": "published",
    "title": "远场桶中功率占比 PIB",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{PIB} = \\frac{P_{\\text{bucket}}}{P_{\\text{total}}}",
    "displayText": "PIB = P_bucket / P_total",
    "readOnlyReference": false,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点16·桶中功率PIB",
    "keywords": [
      "桶中功率",
      "PIB",
      "GB/T 32831",
      "远场能量集中度"
    ],
    "notes": "衡量远场目标圆桶内包含的能量或功率占总输出能量/功率的比例；与斯特列尔比 S_R、远场指向稳定性同属强激光远场传输特性三大指标。",
    "source": "《激光器件及测试技术》9.3.2",
    "slots": [
      {
        "slotId": "slot-pib-r",
        "localVarId": "pib",
        "displaySymbol": "PIB",
        "kindId": "dimensionless",
        "definition": "桶中功率占比",
        "canonicalUnitId": "1",
        "domain": {
          "min": 0,
          "max": 1,
          "minInclusive": true,
          "maxInclusive": true
        },
        "revisionId": "rev-formula-laser-pib-1"
      },
      {
        "slotId": "slot-pib-b",
        "localVarId": "pbucket",
        "displaySymbol": "P_bucket",
        "kindId": "power",
        "objectRole": "bucket",
        "definition": "圆桶孔径内接收功率",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-laser-pib-1"
      },
      {
        "slotId": "slot-pib-t",
        "localVarId": "ptotal",
        "displaySymbol": "P_total",
        "kindId": "power",
        "objectRole": "total",
        "definition": "激光总输出功率",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-pib-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-pib",
        "title": "计算桶中功率占比 PIB = P_bucket / P_total",
        "targetSlotId": "slot-pib-r",
        "inputSlotIds": [
          "slot-pib-b",
          "slot-pib-t"
        ],
        "constantIds": [],
        "rhs": "pbucket / ptotal",
        "guards": [
          "ptotal > 0",
          "pbucket <= ptotal"
        ],
        "stepTemplates": [
          "① 统一桶内功率与总功率单位",
          "② 计算 PIB = P_bucket / P_total"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-pib-1"
      },
      {
        "solveFormId": "sf-pib-to-bucket",
        "title": "由 PIB 占比与总功率 P_total 求圆桶内功率 P_bucket = PIB · P_total",
        "targetSlotId": "slot-pib-b",
        "inputSlotIds": [
          "slot-pib-r",
          "slot-pib-t"
        ],
        "constantIds": [],
        "rhs": "pib * ptotal",
        "guards": [
          "pib >= 0",
          "pib <= 1",
          "ptotal > 0"
        ],
        "stepTemplates": [
          "① 计算桶内功率 P_bucket = PIB · P_total"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-pib-1"
      },
      {
        "solveFormId": "sf-pib-to-total",
        "title": "由桶内功率 P_bucket 与 PIB 占比反求总功率 P_total = P_bucket / PIB",
        "targetSlotId": "slot-pib-t",
        "inputSlotIds": [
          "slot-pib-b",
          "slot-pib-r"
        ],
        "constantIds": [],
        "rhs": "pbucket / pib",
        "guards": [
          "pib > 0",
          "pib <= 1"
        ],
        "stepTemplates": [
          "① 反算总功率 P_total = P_bucket / PIB"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-pib-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-pib-1",
        "solveFormId": "sf-pib",
        "kind": "complete",
        "promptText": "远场指定圆桶内测得功率 865 W，总输出功率 1000 W，求桶中功率 PIB。",
        "knownInputs": {
          "slot-pib-b": {
            "value": 865,
            "unitId": "W"
          },
          "slot-pib-t": {
            "value": 1000,
            "unitId": "W"
          }
        },
        "targetKindId": "dimensionless",
        "expectedValue": 0.865,
        "expectedUnitId": "1",
        "tolerance": 0.0001,
        "expectedStatus": "computable",
        "notes": "86.5%",
        "revisionId": "rev-formula-laser-pib-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-bq-ratio-1",
    "formulaId": "formula-laser-bq-ratio",
    "versionNumber": 1,
    "status": "published",
    "title": "远场桶中功率比 BQ",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{BQ} = \\sqrt{\\frac{P_{\\text{ideal}}}{P_{\\text{real}}}}",
    "displayText": "BQ = √(P_ideal / P_real)",
    "readOnlyReference": false,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点16·桶中功率比BQ",
    "keywords": [
      "桶中功率比",
      "BQ",
      "理想桶中功率",
      "实际桶中功率",
      "远场光束质量"
    ],
    "notes": "高能强激光远场传输质量评价比值：参考理想衍射极限桶内功率 P_ideal 与实际测得桶内功率 P_real 之比的平方根（理论下限 BQ = 1，越接近 1 能量越集中）。",
    "source": "《激光器件及测试技术》9.3.2",
    "slots": [
      {
        "slotId": "slot-bq-val",
        "localVarId": "bq",
        "displaySymbol": "BQ",
        "kindId": "dimensionless",
        "definition": "桶中功率比",
        "canonicalUnitId": "1",
        "domain": {
          "min": 1,
          "minInclusive": true
        },
        "revisionId": "rev-formula-laser-bq-ratio-1"
      },
      {
        "slotId": "slot-bq-ideal",
        "localVarId": "p_ideal",
        "displaySymbol": "P_ideal",
        "kindId": "power",
        "objectRole": "ideal",
        "definition": "理想衍射极限桶中功率",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-laser-bq-ratio-1"
      },
      {
        "slotId": "slot-bq-real",
        "localVarId": "p_real",
        "displaySymbol": "P_real",
        "kindId": "power",
        "objectRole": "real",
        "definition": "实际测得桶中功率",
        "canonicalUnitId": "W",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-bq-ratio-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-bq",
        "title": "由理想与实际桶中功率求 BQ = √(P_ideal / P_real)",
        "targetSlotId": "slot-bq-val",
        "inputSlotIds": [
          "slot-bq-ideal",
          "slot-bq-real"
        ],
        "constantIds": [],
        "rhs": "sqrt(p_ideal / p_real)",
        "guards": [
          "p_ideal > 0",
          "p_real > 0",
          "p_ideal >= p_real"
        ],
        "stepTemplates": [
          "① 统一理想与实际桶中功率单位",
          "② 计算 BQ = √(P_ideal / P_real)"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-bq-ratio-1"
      },
      {
        "solveFormId": "sf-bq-to-real",
        "title": "由理想桶中功率 P_ideal 与 BQ 反求实际桶中功率 P_real = P_ideal / BQ²",
        "targetSlotId": "slot-bq-real",
        "inputSlotIds": [
          "slot-bq-ideal",
          "slot-bq-val"
        ],
        "constantIds": [],
        "rhs": "p_ideal / (bq * bq)",
        "guards": [
          "p_ideal > 0",
          "bq >= 1"
        ],
        "stepTemplates": [
          "① 计算实际桶中功率 P_real = P_ideal / BQ²"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-bq-ratio-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-bq-1",
        "solveFormId": "sf-bq",
        "kind": "complete",
        "promptText": "强激光远场测试中，理想衍射极限桶中功率 P_ideal = 80 W，实际测得桶中功率 P_real = 20 W，求桶中功率比 BQ。",
        "knownInputs": {
          "slot-bq-ideal": {
            "value": 80,
            "unitId": "W"
          },
          "slot-bq-real": {
            "value": 20,
            "unitId": "W"
          }
        },
        "targetKindId": "dimensionless",
        "expectedValue": 2,
        "expectedUnitId": "1",
        "tolerance": 0.0001,
        "expectedStatus": "computable",
        "notes": "BQ = √(80/20) = 2",
        "revisionId": "rev-formula-laser-bq-ratio-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-safety-goggle-diameter-scale-1",
    "formulaId": "formula-safety-goggle-diameter-scale",
    "versionNumber": 1,
    "status": "published",
    "title": "GB 30863 激光护目镜光斑直径缩比等效辐照度",
    "subject": "激光器件及测试技术",
    "displayTex": "E_{\\text{eq}} = E / \\left(\\frac{d}{d_{\\text{ref}}}\\right)^{1.1693\\;(\\text{玻璃})\\;/\\;1.2233\\;(\\text{塑料})}",
    "displayText": "吸收玻璃 E_eq = E / (d / 1 mm)^1.1693；塑料 E_eq = E / (d / 1 mm)^1.2233",
    "readOnlyReference": false,
    "keywords": [
      "GB 30863",
      "护目镜",
      "直径缩放",
      "直径缩比",
      "等效辐照度",
      "吸收玻璃"
    ],
    "notes": "测试光斑直径与标称 1 mm 不一致时，按课件 PDF p28 将表1的限值乘 F(d)，等价地用实测辐照度除以 F(d) 后与原表比较（吸收玻璃指数 1.1693，塑料 1.2233）。",
    "source": "20.麻云凤-激光护目镜的选择2022-11-18.pdf，PDF p28 直径修正、p29 表1",
    "slots": [
      {
        "slotId": "slot-gs-eeq",
        "localVarId": "e_eq",
        "displaySymbol": "E_eq",
        "kindId": "irradiance",
        "objectRole": "equiv",
        "definition": "缩比后等效辐照度",
        "canonicalUnitId": "W/m^2",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-safety-goggle-diameter-scale-1"
      },
      {
        "slotId": "slot-gs-e",
        "localVarId": "e_act",
        "displaySymbol": "E",
        "kindId": "irradiance",
        "definition": "实际激光功率密度/辐照度",
        "canonicalUnitId": "W/m^2",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-safety-goggle-diameter-scale-1"
      },
      {
        "slotId": "slot-gs-d",
        "localVarId": "d_beam",
        "displaySymbol": "d",
        "kindId": "diameter",
        "definition": "实际激光束直径",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false
        },
        "revisionId": "rev-formula-safety-goggle-diameter-scale-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-gs-glass",
        "title": "吸收玻璃护目镜直径缩比等效辐照度 E_eq = E / (d / d_ref)^1.1693",
        "targetSlotId": "slot-gs-eeq",
        "inputSlotIds": [
          "slot-gs-e",
          "slot-gs-d"
        ],
        "constantIds": [
          "const-d-ref-1mm"
        ],
        "rhs": "e_act / (d_beam / d_ref)^1.1693",
        "guards": [
          "e_act > 0",
          "d_beam > 0"
        ],
        "stepTemplates": [
          "① 将实际光斑直径比对标称参考直径 d_ref = 1 mm",
          "② 吸收玻璃的 (d/d_ref)^1.1693 因子用于放大表中限值，实际辐照度除以该因子后与原表比较"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-safety-goggle-diameter-scale-1"
      },
      {
        "solveFormId": "sf-gs-plastic",
        "title": "塑料材质护目镜直径缩比等效辐照度 E_eq = E / (d / d_ref)^1.2233",
        "targetSlotId": "slot-gs-eeq",
        "inputSlotIds": [
          "slot-gs-e",
          "slot-gs-d"
        ],
        "constantIds": [
          "const-d-ref-1mm"
        ],
        "rhs": "e_act / (d_beam / d_ref)^1.2233",
        "guards": [
          "e_act > 0",
          "d_beam > 0"
        ],
        "stepTemplates": [
          "① 塑料材质的 (d/d_ref)^1.2233 因子用于放大表中限值，实际辐照度除以该因子后与原表比较"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-safety-goggle-diameter-scale-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-gs-1",
        "solveFormId": "sf-gs-glass",
        "kind": "complete",
        "promptText": "吸收玻璃激光护目镜承受实际辐照度 500 W/cm²，入射激光光束直径 d = 2 mm，按 GB 30863 直径缩比公式求等效辐照度。",
        "knownInputs": {
          "slot-gs-e": {
            "value": 500,
            "unitId": "W/cm^2"
          },
          "slot-gs-d": {
            "value": 2,
            "unitId": "mm"
          }
        },
        "targetKindId": "irradiance",
        "expectedValue": 2223185.137422332,
        "expectedUnitId": "W/m^2",
        "tolerance": 100,
        "expectedStatus": "computable",
        "notes": "实际 500 W/cm² 除以 2^1.1693，约 222.3 W/cm²",
        "revisionId": "rev-formula-safety-goggle-diameter-scale-1"
      }
    ]
  },
  {
    "revisionId": "rev-formula-laser-pointing-stability-1",
    "formulaId": "formula-laser-pointing-stability",
    "versionNumber": 1,
    "status": "published",
    "title": "远场激光指向稳定性（焦面质心漂移法 θ_drift = Δx / f′）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\theta_{\\text{drift}} = \\frac{\\Delta x}{f'},\\quad \\Delta x = \\theta_{\\text{drift}} \\cdot f'",
    "displayText": "θ_drift = Δx / f'；质心漂移 Δx = θ_drift · f'",
    "readOnlyReference": false,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点16·远场指向稳定性",
    "keywords": [
      "指向稳定性",
      "远场指向稳定性",
      "指向漂移",
      "质心漂移",
      "焦平面",
      "θ_drift",
      "光轴漂移"
    ],
    "notes": "通过长焦距聚焦透镜（焦距 f′）将远场角漂移映射至焦平面 CCD 上的光斑质心位置偏移 Δx；一般精密激光远场指向稳定性为 10~100 μrad，常规工程激光约 1.5 mrad 以内。",
    "source": "《激光器件及测试技术》板书重点16 / GB/T 15175",
    "slots": [
      {
        "slotId": "slot-ps-theta",
        "localVarId": "theta_drift",
        "displaySymbol": "θ_drift",
        "kindId": "angle",
        "objectRole": "pointing",
        "definition": "远场指向漂移角（稳定性）",
        "canonicalUnitId": "rad",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-laser-pointing-stability-1"
      },
      {
        "slotId": "slot-ps-dx",
        "localVarId": "dx",
        "displaySymbol": "Δx",
        "kindId": "distance",
        "objectRole": "centroid_shift",
        "definition": "焦面光斑质心漂移量",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": true
        },
        "revisionId": "rev-formula-laser-pointing-stability-1"
      },
      {
        "slotId": "slot-ps-f",
        "localVarId": "f_len",
        "displaySymbol": "f'",
        "kindId": "focal_length",
        "definition": "聚焦透镜焦距",
        "canonicalUnitId": "m",
        "domain": {
          "min": 0,
          "minInclusive": false,
          "nonzero": true
        },
        "revisionId": "rev-formula-laser-pointing-stability-1"
      }
    ],
    "solveForms": [
      {
        "solveFormId": "sf-ps-theta",
        "title": "由焦面质心漂移 Δx 与透镜焦距 f' 求远场指向漂移角 θ_drift = Δx / f'",
        "targetSlotId": "slot-ps-theta",
        "inputSlotIds": [
          "slot-ps-dx",
          "slot-ps-f"
        ],
        "constantIds": [],
        "rhs": "dx / f_len",
        "guards": [
          "dx >= 0",
          "f_len > 0"
        ],
        "stepTemplates": [
          "① 统一质心漂移 Δx 与焦距 f′ 单位至 m",
          "② 计算远场指向漂移角 θ_drift = Δx / f′ (rad) 并折算 μrad"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-pointing-stability-1"
      },
      {
        "solveFormId": "sf-ps-to-dx",
        "title": "由远场指向稳定性 θ_drift 与焦距 f' 反求焦面允许质心漂移 Δx = θ_drift · f'",
        "targetSlotId": "slot-ps-dx",
        "inputSlotIds": [
          "slot-ps-theta",
          "slot-ps-f"
        ],
        "constantIds": [],
        "rhs": "theta_drift * f_len",
        "guards": [
          "theta_drift >= 0",
          "f_len > 0"
        ],
        "stepTemplates": [
          "① 统一指向漂移角 θ_drift (rad) 与焦距 f′ (m)",
          "② 计算焦平面允许质心漂移 Δx = θ_drift · f′"
        ],
        "reviewed": true,
        "revisionId": "rev-formula-laser-pointing-stability-1"
      }
    ],
    "conditions": [],
    "examples": [
      {
        "exampleId": "ex-ps-1",
        "solveFormId": "sf-ps-theta",
        "kind": "complete",
        "promptText": "远场指向稳定性测试中，焦距 f = 500 mm 透镜焦平面测得光斑质心漂移量 Δx = 25 μm，求远场指向漂移角 θ_drift。",
        "knownInputs": {
          "slot-ps-dx": {
            "value": 25,
            "unitId": "um"
          },
          "slot-ps-f": {
            "value": 500,
            "unitId": "mm"
          }
        },
        "targetKindId": "angle",
        "expectedValue": 0.00005,
        "expectedUnitId": "rad",
        "tolerance": 1e-8,
        "expectedStatus": "computable",
        "notes": "50 μrad",
        "revisionId": "rev-formula-laser-pointing-stability-1"
      }
    ]
  },
  {
    "revisionId": "rev-ref-surface-defects-1",
    "formulaId": "ref-surface-defects",
    "versionNumber": 1,
    "status": "published",
    "title": "表面疵病检测方法与分类标准",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{检测法} = \\{\\text{目视法、滤波成像法、掠射法、散射能量分析法、频谱分析法、机器视觉法}\\}",
    "displayText": "检测方法：目视法、滤波成像法、掠射法、散射能量分析法、频谱分析法、机器视觉法",
    "readOnlyReference": true,
    "examFocusWeight": 9,
    "examFocusTag": "板书重点3·表面疵病与显微镜检验",
    "keywords": [
      "表面疵病",
      "目视法",
      "滤波成像法",
      "高通",
      "低通",
      "暗背景亮缺陷",
      "亮背景暗缺陷",
      "掠射法",
      "散射能量分析法",
      "散射",
      "频谱分析法",
      "机器视觉法",
      "划痕",
      "麻点",
      "40/20",
      "2 mm",
      "显微镜"
    ],
    "notes": "【仅查阅 · 讲义 1.1 & 1.3】① 表面疵病常见种类含麻点、划痕、开口、气泡、破边、破点；按尺度选仪器：微米级用光学/体视/金相显微镜，纳米级用扫描电镜 SEM 与原子力显微镜 AFM，成分分析用能谱/质谱仪；检测法包括目视法、滤波成像法（高通滤波呈暗背景亮缺陷、低通滤波呈亮背景暗缺陷）、掠射法、散射能量分析法、频谱分析法、机器视觉法（依样品表面反射特性选用明场成像与暗场成像，主流采用同轴照明与环形灯照明）。② 根本危害源于光散射与光吸收（致光束质量下降、局部剧烈发热与膜层损坏、杂散光损伤、显著降低激光损伤阈值）。③ 划痕与麻点以长宽比 4:1 为界（>4:1 为划痕），长短划痕以 2 mm 为界；MIL-PRF-13830B 标注 40/20 为前划痕后麻点；划痕总长限值 D/4、间隔 < 0.1 mm 合并计算。",
    "source": "《激光器件及测试技术》第1章 1.1 & 1.3（第1~16页）",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-spectrophotometer-1",
    "formulaId": "ref-spectrophotometer",
    "versionNumber": 1,
    "status": "published",
    "title": "分光光度计四大组成部分",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{分光光度计} = \\text{光源部分} + \\text{分光系统} + \\text{光度计部分} + \\text{检测记录}",
    "displayText": "分光光度计组成：光源部分、分光系统、光度计部分、检测记录；紫外用氢/氘灯，可见/近红外用钨/卤素灯",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点7·分光光度计",
    "keywords": [
      "分光光度计",
      "光源部分",
      "分光系统",
      "光度计部分",
      "检测记录",
      "透反射率",
      "氘灯",
      "氢灯",
      "钨灯",
      "卤素灯",
      "曲率",
      "硅光电池",
      "标准板",
      "双光束",
      "样品光路",
      "参比光路",
      "参比通道"
    ],
    "notes": "【仅查阅 · 讲义第16页 & GJB 1487】① 分光光度计大体由光源部分、分光系统、光度计部分和检测记录四部分组成。双光束比值法比较样品光路与参比光路的信号，减弱共同的光源波动，配 VW 或 VN 绝对反射附件测反射比不确定度约 0.1%。② 常用光源灯：紫外波段用氢灯、氘灯；可见/近红外波段用钨灯、卤素灯。③ 按国军标测透反射比时须考虑样品曲率对光束聚焦/发散（平凸聚焦、平凹发散）的影响；测高反器件配合已知反射率标准板定标，并加入监测硅光电池实时标定以消除入射光波动。",
    "source": "《激光器件及测试技术》第2章 2.2/2.3（第16页）& GJB 1487",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-transmittance-geometry-1",
    "formulaId": "ref-transmittance-geometry",
    "versionNumber": 1,
    "status": "published",
    "title": "测量透射比的九种几何条件与积分球",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{入/出射组合 } \\{ \\text{定向、圆锥、半球} \\} \\times \\{ \\text{定向、圆锥、半球} \\} = 9\\text{ 种}",
    "displayText": "9种几何条件；积分球开口面积 ≤ 1/10~1/20；散射损耗须设两个光陷阱（吸镜面反射光与透射光）",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点7·积分球与双光陷阱",
    "keywords": [
      "透射比",
      "几何条件",
      "九种",
      "双定向",
      "定向-圆锥",
      "定向-半球",
      "双半球",
      "积分球",
      "光阱",
      "光陷阱",
      "开口面积",
      "开口比例",
      "漫透射比",
      "散射",
      "标准板",
      "端口总面积",
      "光泄漏",
      "定向透射",
      "透射光",
      "视场",
      "角度",
      "半球透射",
      "窄视场"
    ],
    "notes": "【仅查阅 · 讲义 2.2（第15~19页）& GJB 1487】① 测量透射比有九种几何条件（双定向、定向-圆锥、定向-半球等）。② 积分球设计要点：开口总面积一般控制在球内表面积的 1/10 或 1/20 以下以保证球内漫反射匀化；端口可灵活扩展——连光谱仪测光谱、连光电探测器+示波器测脉宽和重频、连功率计测功率。③ 测表面散射损耗时，积分球内必须设置两个光陷阱，分别吸收不需要的镜面反射光和透射光，仅让表面疵病引起的散射光在球内匀化后被探测器接收，并依次比对空测背景 I_A、样品信号 I_B 与标准反射板 I_C。④ 窄视场探头主要记录定向透射，可能漏掉大角度的漫透射；积分球可收集含漫透射在内的半球透射。球口过多或过大使光泄漏增加、球壁多次漫反射减少，削弱匀化效果。",
    "source": "《激光器件及测试技术》第2章 2.2（第15~19页）& GJB 1487 方法 113",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-polarization-forms-1",
    "formulaId": "ref-polarization-forms",
    "versionNumber": 1,
    "status": "published",
    "title": "偏振光的常见形式与偏振测量",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{偏振光两种常见形式}: \\text{线偏振光} \\;\\text{与}\\; \\text{椭圆偏振光}\\;(\\text{圆偏振光为其特例})",
    "displayText": "常见两种形式：线偏振光、椭圆偏振光（圆偏振光为椭圆偏振光特例）",
    "readOnlyReference": true,
    "keywords": [
      "偏振光",
      "线偏振光",
      "椭圆偏振光",
      "圆偏振光",
      "偏振态",
      "检偏器",
      "半波片",
      "1/4波片",
      "波片光程差",
      "四分之一波片",
      "四分之一",
      "快轴",
      "快慢轴",
      "相位延迟",
      "入射偏振",
      "线偏振",
      "圆偏振",
      "椭圆偏振",
      "偏振旋转",
      "快轴夹角"
    ],
    "notes": "【仅查阅 · 讲义 3.2（第27页）】① 偏振光中有两种常见的形式，一种是线偏振光，另一种是椭圆偏振光（圆偏振光为椭圆偏振光的特例；另有部分偏振光与拓展的涡旋光）。② 按波片光程差分类：理想半波片（光程差 λ/2）的快慢轴相位延迟为 π（180°）。入射线偏振方向与快轴成 α，出射方向关于快轴镜像对称，旋转量大小为夹角的两倍，α = 45° 时转过 90°。理想四分之一波片（光程差 λ/4）的快慢轴相位延迟为 π/2（90°）。入射线偏振与快轴成 45° 时两正交分量等振幅，可得到圆偏振；两分量均非零、振幅不等时得到椭圆偏振。",
    "source": "《激光器件及测试技术》第3章 3.2（第27页）",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-interferometer-pv-rms-1",
    "formulaId": "ref-interferometer-pv-rms",
    "versionNumber": 1,
    "status": "published",
    "title": "干涉仪面形评价参数与表面粗糙度要素",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{面形}: \\text{PV (峰谷值偏差)},\\; \\text{RMS (均方根偏差)}\\quad|\\quad \\text{高频要素}: \\text{评定基准线、取样长度、评定长度}",
    "displayText": "干涉仪参数：峰谷值偏差 (PV) 与均方根偏差 (RMS)；高频粗糙度三要素：评定基准线、取样长度、评定长度",
    "readOnlyReference": true,
    "examFocusWeight": 12,
    "examFocusTag": "板书重点4·低频宏观起伏与面形波前",
    "keywords": [
      "干涉仪",
      "Zygo",
      "PV",
      "RMS",
      "PSD",
      "峰谷值偏差",
      "均方根偏差",
      "低频宏观起伏",
      "轮廓仪",
      "波前畸变",
      "面形",
      "表面质量高频",
      "评定基准线",
      "取样长度",
      "评定长度",
      "中线制",
      "Zernike",
      "Legendre",
      "相位式光栅干涉",
      "光栅干涉"
    ],
    "notes": "【仅查阅 · 讲义 6.2 & 6.4.4】① 低频面形（空间周期 > 33 mm，低频宏观起伏）常用 Zygo 激光干涉仪（输出 PV、RMS、PSD 及 PV_m/PV_20/PV_q/PV_r 抑制噪点）或轮廓仪测定，圆域正交波面常用 Zernike 多项式拟合、柱面/方形域用 Legendre 多项式，低频误差直接引起波前畸变。② 高频粗糙度（< 0.12 mm）需确定评定基准线（中线制唯一、包络制不唯一）、取样长度（含 ≥ 5 个峰谷）与评定长度；接触式 PGI 轮廓仪带红宝石小触针扫描，用相位式光栅干涉法（±1 级衍射干涉）测触针位移得二维/三维形貌，非接触式用白光干涉仪零光程差峰值扫描测表面粗糙度 Ra/Rq。",
    "source": "《激光器件及测试技术》第6章 6.2 & 6.4.4",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-longitudinal-mode-1",
    "formulaId": "ref-longitudinal-mode",
    "versionNumber": 1,
    "status": "published",
    "title": "纵模选择器件与激光参数三维评价体系",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{选纵模}: \\{\\text{窄带介质膜、光栅、棱镜}\\}\\quad|\\quad\\text{强度:功率/能量；空域:光束质量；时域:脉宽/重频}",
    "displayText": "选纵模器件：窄带介质膜、光栅、棱镜（普通反射镜不选模）；评价维度：强度(功率或能量)、空域(光束质量)、时域(脉宽或重频)",
    "readOnlyReference": true,
    "keywords": [
      "选择纵模",
      "纵模",
      "窄带介质膜",
      "光栅",
      "棱镜",
      "评价激光参数",
      "强度",
      "空域",
      "时域",
      "光束质量",
      "功率或能量",
      "脉宽或重频"
    ],
    "notes": "【仅查阅】色散/窄带滤波元件（窄带介质膜、光栅、棱镜、F-P 标准具）可用于纵模选择，普通全反镜无选频选模能力。激光参量三大评价维度：强度（功率或能量）、空域（光束质量）、时域（脉宽或重频）；系统级测试亦按光域（光谱/波长/线宽）、时域、频域与空域展开。",
    "source": "《激光器件及测试技术》课程讲义",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-ultrafast-pulse-width-1",
    "formulaId": "ref-ultrafast-pulse-width",
    "versionNumber": 1,
    "status": "published",
    "title": "皮秒/飞秒超短脉冲宽度测量设备",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{ps / fs 脉宽测量} \\Rightarrow \\text{自相关仪} \\;/\\; \\text{FROG 仪}",
    "displayText": "皮秒、飞秒脉宽常用设备：自相关仪、FROG 仪（频率分辨光学开关）",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点14·超短脉宽分级测量",
    "keywords": [
      "皮秒",
      "飞秒",
      "脉冲宽度",
      "脉宽",
      "自相关仪",
      "FROG",
      "SPIDER",
      "光电探测器",
      "超短脉冲",
      "分光镜",
      "延迟反射镜",
      "倍频光",
      "基频光",
      "强度自相关",
      "时间延迟",
      "光程差延迟",
      "自相关迹",
      "非共线强度自相关",
      "角反射镜",
      "半反半透镜",
      "非线性晶体",
      "光路",
      "不能直接给出",
      "波形和相位",
      "解卷积因子",
      "表 C.1",
      "干涉自相关",
      "共线干涉自相关",
      "峰背比",
      "8:1",
      "脉冲相位"
    ],
    "notes": "【仅查阅 · 板书重点14】① 脉宽按量级分四档选用仪器：CW 连续光与 ms~μs 脉宽（较慢）用常规光电探测器；ns 脉宽用高速光电探测器+示波器；ps 脉宽用条纹相机或光学自相关仪；fs~as 极短脉冲受电子学带宽限制须用光学非线性手段——自相关仪、SPIDER（光谱相位干涉仪）、FROG 仪（频率分辨光学开关）。② 自相关仪核心光路原理：入射光经半反半透分光镜分为两路，一路经固定反射镜、另一路经可双向扫描移动的延迟反射镜引入可调光程差延迟；两束平行光经聚焦镜会聚通过非线性倍频晶体产生非共线倍频信号，挡掉两侧基频光仅让中间倍频光进入光电探测器记录自相关迹。③ 按图 B.1：半反半透镜分成两束，一路经固定反射镜，另一路经微动台上的角反射镜（双向移动 ↔，改变光程差和延迟 τ）。初调等光程并平行入射聚焦透镜，两束在非线性晶体处非共线重叠、和频产生二次谐波。挡去两路基频，只让中间的倍频信号经聚焦透镜到探测器，记录信号随延迟的变化。④ S(τ)=∫I(t)I(t−τ)dt。强度积分丢失相位，多个强度波形可有相同自相关；据 FWHM 估计真实脉宽须假定波形，τ_H=τ_ac/k。表 C.1 给高斯 1.41（理论 √2≈1.414）、sech² 1.54（约 1.543），未知波形可经验取 1.5，报告需注明波形未知、经验因子及所得估计脉宽。⑤ 共线干涉自相关的峰值/背景比 8:1，能提供部分相位线索。峰背比和干涉自相关迹不能唯一恢复脉冲的完整强度和相位，可用 FROG 或 SPIDER 进行重构。",
    "source": "GB_T 41572-2022 脉冲激光时域主要参数测量方法.pdf，PDF p13 式（10）、p25 图 B.1、p26 图 B.2–B.3、p30 表 C.1（对应印刷 p9、21、22、26）",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-high-power-meter-1",
    "formulaId": "ref-high-power-meter",
    "versionNumber": 1,
    "status": "published",
    "title": "激光功率计与能量计分类、量程及响应时间（板书重点11/12）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{功率(5类)}: \\text{光电(ns)}\\cdot\\text{热释电}(\\mu\\text{s})\\cdot\\text{吸收体(s)}\\cdot\\text{热电堆(s)}\\cdot\\text{光压(ms)}\\;|\\;\\text{能量(2类)}: \\text{光电(ns), 热释电}(\\mu\\text{s})",
    "displayText": "功率计5类：光电型(nW~mW, ns)、热释电型(μs)、吸收体水冷(s)、热电堆(s)、光压式/光压型(ms)；能量计2类：光电型(ns)、热释电(μs)",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点11/12·功率与能量探测器",
    "keywords": [
      "超高功率",
      "功率计",
      "能量计",
      "流水式",
      "体吸收型",
      "吸收体",
      "热电堆",
      "光压式",
      "光压型",
      "光电式",
      "光电型",
      "热释电",
      "靶斑仪",
      "反射式能量计",
      "毛玻璃",
      "恒定",
      "居里温度",
      "灵敏面",
      "1 Hz",
      "响应时间",
      "1/10",
      "衰减片",
      "说明书",
      "安全",
      "热电堆功率计",
      "高速光电探测器",
      "平均功率",
      "脉冲波形",
      "光电功率计",
      "光谱响应度",
      "光电流",
      "波长切换",
      "热释电探头",
      "斩波",
      "稳定照射"
    ],
    "notes": "【仅查阅 · 板书重点11/12 & 讲义 7.1】① 激光功率计五大探测器与响应时间：光电型（nW~mW 极小功率、响应快，可达纳秒级，配示波器观测脉冲波形，非常脆弱、强光必衰减）、热释电型（中等功率/脉冲能量、较快 μs 级，可测 >5000 Hz 脉冲，基于 i_π = A₀·λ·dT/dt 对恒定辐射无反应、居里温度 T₀ 时自发极化消失）、热电堆（吸收光后转为热信号，响应慢，常为秒级，适合读平均功率）、体吸收型/流水式（大功率/强激光、慢 s 级，捕捉不到 1 Hz 单脉冲波形）、光压式（高功率无损测量、ms 级）。② 能量测量补充：纳焦级小能量用光电/光纤探测器；兆焦/千焦级高能脉冲采用反射式能量计、积分球+探测器或靶斑仪（面板后集成数千个小光电探测器加权恢复总能量）；灵敏面直径应大于被测光束直径 2 倍以上。③ 仪器安全铁律：使用前必先看说明书；工作功率/能量必须低于设备损伤阈值的 1/10，超量程必须加衰减片；带毛玻璃窗口的能量计吸收强，强脉冲直打易炸裂。④ 光电功率计的光谱响应度随波长变化，相同功率照到探测器上可产生不同光电流。功率换算采用对应波长的校准响应度。⑤ 热释电信号取决于晶体温度变化率 dT/dt，适用于脉冲或斩波造成的温变；稳定照射达到热平衡后，温度变化率趋零。",
    "source": "《激光器件及测试技术》第7章 7.1",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-far-field-beam-quality-1",
    "formulaId": "ref-far-field-beam-quality",
    "versionNumber": 1,
    "status": "published",
    "title": "远场光束质量与传输特性评价指标（板书重点15/16）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{远场传输} = \\{\\text{桶中功率 PIB},\\; \\text{斯特列尔比 } S_R,\\; \\text{远场指向稳定性 } (10\\sim100\\,\\mu\\text{rad}/1.5\\,\\text{mrad})\\}",
    "displayText": "远场指标：桶中功率 PIB、斯特列尔比 S_R、BQ = √(P_ideal/P_real)、远场指向稳定性（偏移量÷焦距）、β 因子、M² 因子",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点16·远场传输特性与指向稳定性",
    "keywords": [
      "远场光束质量",
      "远场特性",
      "远场发散角",
      "高斯光束",
      "束腰直径",
      "传输特性",
      "斯特列尔比",
      "自适应光学",
      "M²",
      "M2因子",
      "双曲线",
      "ABC拟合",
      "像传递",
      "线功率密度",
      "线性外推",
      "BPP",
      "β因子",
      "衍射极限倍率",
      "BQ",
      "PIB",
      "桶中功率",
      "远场指向稳定性",
      "指向稳定性",
      "10~100 μrad",
      "1.5 mrad",
      "波前分布",
      "RMS",
      "SP",
      "3~4小时",
      "均方根不稳定度",
      "峰峰值不稳定度",
      "N-1",
      "1/u + 1/v",
      "薄透镜",
      "电光",
      "10%",
      "30%",
      "衰减",
      "远场峰值",
      "轴外光晕",
      "桶尺寸",
      "桶半径",
      "桶中心",
      "环围功率",
      "BPF",
      "衍射极限",
      "硬边光阑",
      "环围功率比",
      "参考峰值"
    ],
    "notes": "【仅查阅 · 板书重点16 & GB/T 15175】① 常用光束质量指标包括 M²、BPP、衍射倍率 β、斯特列尔比 SR 和桶中功率比 PIB。沿轴测量多个位置的直径，可通过 D²(z) 的二次拟合求束腰位置、束腰直径和远场发散角。BPP 常用 mm·mrad。实际评估时应统一束宽定义和参考口径。② 稳定性与 GB/T 15175 要点：老化与功率稳定性须连续考核 3~4 小时以上（尤其紫外激光器膜层/晶体易衰减）；贝塞尔公式分母取 N-1，验收须区分均方根不稳定度 RMS（数值偏小如 0.x%）与峰峰值不稳定度 ΔP/S_P（数值较大可达 3%）；薄透镜像传递法 1/u + 1/v = 1/f 反推腔内物方束腰；强激光线功率密度（功率/光斑直径，W/cm）最大工程优势是可线性外推（小光斑推大光斑）；电光效率（灯泵约 10%、半导体约 30%，储能 1/2 CU²）；测试前按损伤阈值 1/10 以下衰减（前置毛玻璃强吸收易炸裂）；参数口径国标 14 个、讲义 19 项、系统 24 个互不替代。③ 斯特列尔比的分子为实际光束远场轴上峰值光强，分母为同功率、相位均匀的理想参考远场峰值。相同斯特列尔比仍可对应不同的轴外分布。④ PIB 等于给定桶内功率除以总功率。比较远场 PIB 时统一桶尺寸（半径或角半径）、桶中心和总功率的归一化口径。⑤ 通用远场比较：β 是同一环围功率比 η 时实测与参考的发散角或相应束宽之比；束宽大于参考衍射尺度时可用。BQ=√(u_ref/u_real)，BPF=u_real/u_ref，u 是同一衍射极限角内的桶中功率比。按圆形参考 u_ref≈0.838 时，BPF≈1.19P_h/P_t（功率均用 W）。BQ/BPF 适于实测束宽接近参考衍射尺度。β、BQ 通常由大向 1 接近，BPF、SR 和 PIB 向上限 1 接近；有限桶的理想衍射参考也可以小于 1。SR 描述轴上峰值和波前校正效果，PIB 直接给定桶内收集比例。M² 依赖可测的二阶矩和有意义的束腰；不规则多斑和硬边光阑产生的长尾可使二阶矩不稳定甚至发散。",
    "source": "GBT 32831—2016高能激光光束质量评价与测试方法.pdf，PDF p6–7（印刷 p2–3），§3.6–3.8、式（1）–（3）；中国科学院大学课程讲义-激光器件及测试技术-外发.pdf，PDF p156–159，§9.2–9.3",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-gb30863-goggles-guide-1",
    "formulaId": "ref-gb30863-goggles-guide",
    "versionNumber": 1,
    "status": "published",
    "title": "GB 30863 / EN 207 激光防护镜选型与缩放规范",
    "subject": "激光器件及测试技术",
    "displayTex": "D_{\\lambda} = \\lg\\!\\left(\\frac{E_{\\text{laser}}}{\\text{MPE}}\\right),\\quad d_{\\text{scale}} = \\begin{cases} d^{1.1693}, & \\text{吸收玻璃} \\\\ d^{1.2233}, & \\text{塑料} \\end{cases}",
    "displayText": "D_λ = lg(实际暴露 / MPE)；区分 D(连续)/I(长脉冲)/R(巨脉冲或调Q)/M(锁模) 工作模式；直径缩放玻璃 d^1.1693 / 塑料 d^1.2233",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "核心大题·EN207/GB30863护目镜选型",
    "keywords": [
      "GB 30863",
      "EN 207",
      "护目镜",
      "防护镜",
      "L等级",
      "D/I/R/M",
      "工作模式代号",
      "模式代号",
      "麻云凤",
      "皮秒",
      "纳秒",
      "选型差异",
      "直径缩放",
      "表1",
      "测试持续时间",
      "F(d)",
      "T_i",
      "A.7"
    ],
    "notes": "【仅查阅 · 麻云凤《激光护目镜的选择》& EN 207】① 护目镜查表选型四步法：定波长区间 → 定工作模式代号 D（连续 > 0.25 s）、I（长脉冲 1 μs~0.25 s）、R（巨脉冲/调 Q 1 ns~1 μs）、M（锁模超短脉冲 < 1 ns，皮秒/飞秒级） → 计算峰值功率与功率密度/能量密度并统一表头单位（牢记 1 W/cm² = 10⁴ W/m²、1 J/cm² = 10⁴ J/m²） → 按计算值向上取整查表确定防护 L/LB 档位。② L 等级按 10 倍递进，应选等级需覆盖实际最高功率/能量密度（即 LB ≥ log₁₀(实际/基准)）；中间波段 M 列与 I/R 列各有独立限值，对应不同的脉宽范围和损伤机制。课程比较题所说的高出 1 个 L 等级属于特定查表结果，实际相差几档随密度和适用条件变化。③ 测试光斑直径与标称直径（1 mm）不同时需进行直径尺度缩放：对表1限值乘 F(d)：吸收玻璃 F(d)=d^1.1693，塑料 F(d)=d^1.2233，d 以 mm 计。若保持原表限值不变，则用实际密度除以 F(d) 做等价比较。④ EN 207 课件 PDF p21 的模式划分和 p29 表1的试验持续时间各有用途。p21 的 D/I 分界为 0.25 s，用于标记模式。p29 表1 的 >315–1400 nm 波段，I/R 合并列测试持续时间为 10⁻⁹–5×10⁻⁴ s，用 H（J/m²）。D 列测试持续时间大于 5×10⁻⁴ s，用平均功率密度（W/m²）。重复脉冲课堂示例用 N=fT、k=N^(1/4)，平均功率按 D 列校核；当间隔大于 T_i，按 A3.3.2 转 A.7，课件没有展开 A.7。记录波长范围、模式和等级。",
    "source": "20.麻云凤-激光护目镜的选择2022-11-18.pdf，PDF p21 模式表、p28 直径修正、p29 表1、p30 表 A.1/A3.3.2、p31 A3.3.3",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-gb7247-safety-classes-1",
    "formulaId": "ref-gb7247-safety-classes",
    "versionNumber": 1,
    "status": "published",
    "title": "GB/T 7247.1-2024 激光产品安全分级与工程防护矩阵",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{Class}: \\text{1 / 1M / 1C} \\to \\text{2 / 2M} \\to \\text{3R} \\to \\text{3B} \\to \\text{4}",
    "displayText": "安全分级：用给定波长、持续时间与测量条件下的可达发射极限（AEL）进行产品分类；用 MPE 评估眼或皮肤照射",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点18·激光辐射安全分级",
    "keywords": [
      "GB/T 7247.1",
      "安全分级",
      "激光安全",
      "激光辐射安全",
      "职业防护",
      "职业安全",
      "防护措施",
      "1类",
      "2类",
      "3类",
      "4类",
      "Class 1",
      "Class 2",
      "Class 3R",
      "Class 3B",
      "Class 4",
      "人眼",
      "皮肤",
      "AEL",
      "MPE",
      "NHZ",
      "LTCA",
      "防电",
      "防火",
      "防尘",
      "防毒气",
      "联锁",
      "可达发射",
      "可达发射极限",
      "最大允许照射",
      "产品分类",
      "额定输出",
      "防护外壳",
      "1M",
      "2M",
      "光学仪器",
      "望远镜",
      "放大镜",
      "标称危害区"
    ],
    "notes": "【仅查阅 · 讲义 10.3–10.4 与 GB/T 7247.1-2024】① AEL 是产品类别允许的最大可达发射，分类按相应波长、持续时间和测量条件比较人员可接触的发射。防护外壳和联锁可限制可达发射，因此相同的内部激光输出可能对应不同的产品类别。② 1M 和 2M 的观看条件需考虑光学仪器，望远镜或放大镜对光束的收集和聚焦可能增加进入眼睛的辐射，风险区别于裸眼直视。③ 讲义的可见连续光示例限值为 1 类约 0.39 mW（650 nm 等特定测试条件）、2 类 1 mW（400~700 nm，0.25 s 时间基准）、3R 5 mW、3B 500 mW；具体以相应 AEL 表和测量规则为准。Class 1 对应规定测量条件下的 1 类 AEL；Class 3R 的直视可有危害，Class 3B 关注直射和镜面反射，Class 4 也应考虑漫反射和火灾风险。讲义工程防护示例包括 3B 的钥匙开关以及 4 类的联锁与挡板。脉冲分类需核对单脉冲和平均功率双重判据，适用时还检查脉冲串修正。④ MPE 是评估人员眼或皮肤暴露的最大允许照射量。NHZ 指经直射、反射或散射暴露可能超过适用 MPE 的区域。讲义将 NHZ 用于确定激光治疗控制区 LTCA。⑤ 实验风险还包括触电和火灾，激光加工可产生烟尘或有害气体，应识别防电、防火、防尘、防毒气等需求。",
    "source": "GB/T 7247.1-2024《激光产品的安全》",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-gb41572-pulse-timing-1",
    "formulaId": "ref-gb41572-pulse-timing",
    "versionNumber": 1,
    "status": "published",
    "title": "GB/T 41572-2022 脉冲激光器脉冲时域特性测试方法",
    "subject": "激光器件及测试技术",
    "displayTex": "\\tau_{\\text{FWHM}} = \\text{半高全宽},\\quad \\tau_{\\text{actual}} = \\sqrt{\\tau_{\\text{meas}}^2 - \\tau_{\\text{sys}}^2},\\quad \\text{对比度} = \\frac{P_{\\text{peak}}}{P_{\\text{pre/post}}}",
    "displayText": "涵盖 FWHM 脉宽、上升/下降时间 (10%~90%)、脉冲时间对比度、重频抖动、超短脉冲自相关与仪器响应去卷积",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点14·频率与相位噪声",
    "keywords": [
      "GB/T 41572",
      "时域参数",
      "脉冲能量",
      "峰值功率",
      "重复频率",
      "占空比",
      "频率",
      "脉宽",
      "上升时间",
      "时间对比度",
      "示波器",
      "50 Ω",
      "频谱仪",
      "光电探测器",
      "相位噪声",
      "条纹相机",
      "自相关仪",
      "FROG"
    ],
    "notes": "【仅查阅 · 板书重点14 & GB/T 41572-2022】① 脉冲激光独有的时域/能量表征参量包括单脉冲能量、脉冲峰值功率、重复频率与占空比（平均功率/峰值功率），以及半高全宽 (FWHM)、10%~90% 上升时间与时间对比度。② 激光重复频率与脉冲波形及相位噪声测量三大核心仪器：高速示波器（务必接入 50 Ω 阻抗匹配端接，采样率 ≥ 5 倍信号带宽，看单脉冲外部形状）、频谱仪（查看皮秒/飞秒锁模底座细节与边带相位噪声）、光电探测器。③ 画光路图考点（强度自相关、FROG、SPIDER 必须绘制真实光路而非方框图）：含分束镜、反射镜、可调扫描延迟线、聚焦透镜、非线性倍频晶体、基频光滤除片与光电探测器（SPIDER 另含 10 cm 色散晶体）。④ 超短脉冲测宽区分强度自相关与干涉自相关；按脉冲形状选择解卷积因子。强度自相关 FWHM 可乘高斯约 0.707 或 sech² 约 0.648 得脉宽，亦即分别除以约 1.414 或 1.543。",
    "source": "GB_T 41572-2022 脉冲激光时域主要参数测量方法.pdf，PDF p13 式（10）、p25 图 B.1、p30 表 C.1",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-crds-vs-vw-1",
    "formulaId": "ref-crds-vs-vw",
    "versionNumber": 1,
    "status": "published",
    "title": "高反射率测量三大方法对比：单次反射、V-W双反射与光腔衰荡法(CRDS)",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{单次反射(适合中低反)} \\;\\to\\; \\text{V-W 二次反射(消漂移)} \\;\\to\\; \\text{CRDS 衰荡法}(R>99.9\\%)",
    "displayText": "单次反射适于低中反；V-W 双反射法测量 R² 消除探测器标定误差；CRDS 测 R > 99.9% 超高反腔镜",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点7·透反射率测量对比",
    "keywords": [
      "反射率",
      "反射率测量",
      "透反射率",
      "高反膜",
      "反射法",
      "双反射",
      "标定误差",
      "光源",
      "标准板",
      "双光路",
      "损耗",
      "2n",
      "开方",
      "单次反射法",
      "V-W法",
      "二次反射法",
      "光腔衰荡法",
      "CRDS",
      "高反射率",
      "对比",
      "衰减时间",
      "衰荡时间",
      "腔内光泄漏",
      "高反镜",
      "反射损耗"
    ],
    "notes": "【仅查阅 · 讲义 2.4 & 2.5】测量透射比/反射比若测一次直接相除易受光源功率起伏、光路漂移与探测器标定误差影响，常配合已知反射率标准板比对或双光路实时监视。三种反射比测量方法及精度对比：① 单次反射法结构简单，典型精度约 2.0%；② V-W 二次反射法光路对称、测 R² 开方消除标定误差，典型精度约 1.0%；③ 多次反射法 R = (I₂/I₁)^(1/(2n)) 经历 2n 次反射开 2n 次方，但准直偏差与漂移误差随次数传递放大；④ 光腔衰荡法 (CRDS) 直接测量腔内单指数衰荡时间常数 τ 而不依赖入射绝对光强，可减小光源幅值波动的影响，适于极低损耗腔镜（讲义示例：R > 99.99%，精度可优于 10⁻⁴）。停止激励后，光在腔中多次往返，拟合泄漏光强的指数衰减时间常数；腔长和其他损耗固定时，反射损耗越小，衰减时间越长。",
    "source": "《激光器件及测试技术》第2章 2.4~2.5",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-polarimetry-methods-1",
    "formulaId": "ref-polarimetry-methods",
    "versionNumber": 1,
    "status": "published",
    "title": "激光偏振态测量核心方法与 Jones / Stokes 矩阵表征",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{电矢/Jones 矩阵(全相干)} \\quad|\\quad \\text{Stokes 矢量 } (S_0,S_1,S_2,S_3)\\text{ & 旋转1/4波片法(部分偏振)}",
    "displayText": "一般器件测偏振度、晶体自身用消光比；旋转 1/4 波片法（线偏 4 倍频 / 圆偏 2 倍频）；高消光比法 & 磁光双调制法",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点8·偏振检测与PBS",
    "keywords": [
      "偏振测量",
      "偏振检测仪",
      "Jones矩阵",
      "Stokes",
      "Stokes矩阵",
      "斯托克斯",
      "全斯托克斯",
      "S₀",
      "S0",
      "PBS",
      "45°",
      "布儒斯特",
      "布鲁斯特",
      "旋转1/4波片",
      "4倍频",
      "4 倍频",
      "2倍频",
      "正交偏光",
      "偏振度",
      "消光比",
      "退偏",
      "自激振荡",
      "双镜检测",
      "检偏器",
      "偏振消光比",
      "功率读数",
      "最大功率",
      "最小功率",
      "正交偏光法",
      "偏振器",
      "通光",
      "消光状态",
      "透射比"
    ],
    "notes": "【仅查阅 · 板书重点8 & 讲义第3章】① 一般器件测试偏振度，而大口径激光增益晶体（钕玻璃、YAG、YVO₄ 等）用消光比测退偏现象；若晶体消光比差（退偏严重），放大器会产生自激振荡、吃掉主振荡能量；常规激光器消光比约 100:1 ~ 1000:1。② 完全偏振光用 2 分量 Jones 矩阵，实际部分偏振光须采用 4 参量全斯托克斯 Stokes 矢量 (S₀, S₁, S₂, S₃)（水平线偏振光 (1, 1, 0, 0)、垂直线偏振光 (1, -1, 0, 0)、右/左旋圆偏振光 (1, 0, 0, ±1)；部分偏振光满足 S₀² > S₁²+S₂²+S₃²，偏振度 DOP = √(S₁²+S₂²+S₃²)/S₀）。③ 旋转 1/4 波片+检偏器法：线偏振呈 4 倍频调制、圆偏振呈 2 倍频、椭圆偏振含直流+2倍频+4倍频；正交偏光法用 PBS 偏振分光棱镜、45° 偏振片测消光比 PER = 10·log₁₀(P_max/P_min)，以及双镜检测法。旋转检偏器时，记录最大功率 P_max 和最小功率 P_min，线性消光比为 P_max/P_min，以 dB 表示为 10·log₁₀(P_max/P_min)。④ 高消光比法（双平行起偏棱镜，精度优于 10⁻⁹）与磁光双调制法（基频幅值为零判别正交/平行）均不适用于空气隙偏振棱镜与布鲁斯特型偏振器；波片与偏振器采购须区分 45° 与布儒斯特角安装。⑤ 正交偏光法记录正交的主透射和主消光两种状态，评估被抑制偏振分量的泄漏。若用最小透射比除以最大透射比表示消光，泄漏越小，比值越小；若按主透射除以主消光报告 dB，数值方向相反。",
    "source": "《激光器件及测试技术》第3章 3.2 & 3.3",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-stress-test-methods-1",
    "formulaId": "ref-stress-test-methods",
    "versionNumber": 1,
    "status": "published",
    "title": "光学玻璃残余应力双折射测量四大经典方法与中部/边缘应力",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{干涉色法} \\;\\cdot\\; \\text{1/4波片法(Senarmont)} \\;\\cdot\\; \\text{半影检偏器法} \\;\\cdot\\; \\text{补偿法}",
    "displayText": "中部应力(内外降温差) vs 边缘应力(炉温不均)；按单位厚度 δ/l 判级 D0~D3 (3/5/10/20 nm/cm)；四法对比与精度",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点6·应力仪测定",
    "keywords": [
      "测试应力",
      "残余应力",
      "应力",
      "应力仪",
      "应力双折射",
      "双折射",
      "光学玻璃",
      "热变形",
      "夹持变形",
      "塞纳蒙",
      "Senarmont",
      "测试方法",
      "双折射测量",
      "干涉色法",
      "简式偏光仪",
      "四分之一波片法",
      "读数偏光仪",
      "半影检偏器",
      "补偿式",
      "中部",
      "边缘",
      "D0",
      "δ/l",
      "单位厚度",
      "300 nm",
      "800",
      "±3 nm",
      "15 倍",
      "光学元件应力",
      "正交偏振分量",
      "折射率差",
      "正交消光",
      "零位",
      "半影",
      "半影检偏器",
      "光程差",
      "干涉色",
      "应力评级"
    ],
    "notes": "【仅查阅 · 讲义第5章】① 产生原因与危害：光学元件残余应力主要源于晶体/玻璃生长高低温热变形（退火内外层降温不均生中部应力、炉温不均生边缘应力）及大口径元件机械夹持变形；应力可使原本各向同性的玻璃产生双折射，沿两个主轴的折射率不同，导致正交偏振分量的相位延迟或光程差。危害是引起退偏、波前畸变与光斑强度不均匀调制，降低抗损伤能力。测试结果常用长度单位纳米 (nm) 表示光程差，判级须按单位厚度光程差 δ/l（中部 D0/D1/D2/D3 = 3/5/10/20 nm/cm）。② 四大偏振干涉测试方法：干涉色法（简式偏光仪，300 nm 起显色、精度仅约 100 nm 仅定性、>800~900 nm 难辨级次）；四分之一波片法（塞纳蒙法 / Senarmont，δ = λγ/π，人眼判消光误差约 1° 对应 ±3 nm）；半影检偏器法（灵敏度提高 15 倍以上）；巴比涅补偿器/应力仪（精度可达 λ/20）。③ 干涉色法在小光程差时主要看到亮度变化，颜色不明显。大光程差时高级干涉色与低级干涉色相似，难以判断级次，适合定性或粗估。④ 塞纳蒙法先用无样品的起偏器、检偏器正交消光建立零位，按实验布局加入波片和试件后重新找消光，取检偏器相对零位的转角及测量波长换算光程差。⑤ 半影检偏器有两个半视场，使用两侧等亮的判据。人眼较容易察觉相邻视场的亮度差。",
    "source": "《激光器件及测试技术》第5章 5.2 & 5.3",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-beam-profile-methods-1",
    "formulaId": "ref-beam-profile-methods",
    "versionNumber": 1,
    "status": "published",
    "title": "光束质量近场均匀性及束宽/功率密度测试（板书重点15）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{近场}: \\{\\text{均匀性、分布、对称性}\\}",
    "displayText": "4σ准则：一阶矩定中心、二阶矩定束宽；典型束宽定义、套孔法与刀口法",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点15·近场远场光束质量测量",
    "keywords": [
      "光束宽度测量",
      "光束质量",
      "光斑测量",
      "近场",
      "均匀性",
      "对称性",
      "CCD",
      "光束质量分析仪",
      "四象限仪",
      "四象限探测器",
      "红外相机",
      "套孔法",
      "86.5%",
      "63.2%",
      "刀口法",
      "狭缝法",
      "变孔径法",
      "一阶矩",
      "二阶矩",
      "M²",
      "光斑",
      "光斑背景",
      "背景杂光",
      "边缘噪声",
      "束宽",
      "1/e²",
      "FWHM",
      "半高全宽",
      "刀口扫描",
      "移动刀口",
      "刀口位置",
      "透过功率",
      "直接成像",
      "二维强度"
    ],
    "notes": "【仅查阅 · 板书重点15 & GB/T 27666】① 近场与五种束宽定义：1/e (63.2%)、1/e² (86.5%)、半高全宽 (FWHM，峰值 1/2)、高斯拟合、二阶矩；其中 4σ 准则由一阶矩定光斑中心坐标、二阶矩定光束宽度。强激光及非稳腔光斑呈非高斯分布，二阶矩按距光束中心的距离平方加权，边缘弱背景也可能使束宽偏大，分析前应做背景扣除，故不宜仅靠单一 M² 因子评价。② 近场设备：CCD 相机面阵成像法（前须加多组衰减片，毫瓦级打入）、光束质量分析仪、四象限探测器/四象限仪（直接输出光斑位置/指向坐标）、红外相机、移动刀口法（高斯束常取累计透过功率 84% 和 16% 的刀口位置，位置差近似乘 2 得直径）、移动狭缝法、套孔法（透过率 86.5% 对应 1/e² 直径）。③ 高斯强度从中心向外单调下降，1/e² 强度低于峰值 1/2，故 1/e² 直径大于 FWHM。面阵相机直接记录二维强度分布；单方向刀口扫描记录累计透过功率，其对位置的导数对应一个方向的强度投影，可据此估算该方向束宽。",
    "source": "GB/T 27666-2011 附录 A.4 / 讲义第9章",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-high-energy-calorimetry-1",
    "formulaId": "ref-high-energy-calorimetry",
    "versionNumber": 1,
    "status": "published",
    "title": "高能强激光功率/能量测量：校准体系、水吸收深度与量热计优化",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{锥腔 }E=\\frac{M C_p \\Delta T}{f(\\lambda)},\\quad \\text{水流 }P=4.19\\,V_m C_p \\Delta T,\\quad A=P_{\\text{入}}-P_{\\text{主}}-P_{\\text{分}}",
    "displayText": "直接(被动/主动冷却/水流热平衡<1s)与间接取样(1/1000偏移致100%误差)；水吸收 10.6μm 1mm vs 1.064μm 100mm；逐级传递(8~9)%",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点11/12·高能能量计量与校准",
    "keywords": [
      "高能激光能量计",
      "万瓦级",
      "功率计",
      "扩展不确定度",
      "k=2",
      "分束器",
      "量热计",
      "被动吸收",
      "主动冷却",
      "水流直接吸收",
      "体积吸收",
      "万瓦校准",
      "逐级传递",
      "三级量值传递",
      "1/1000",
      "取样比",
      "电热等效",
      "功率密度",
      "热损",
      "校准",
      "积分球",
      "吸收",
      "8%",
      "8~9%",
      "水",
      "探测体制",
      "光辐射计",
      "热量计",
      "吸收体",
      "热容",
      "温升",
      "脉冲能量",
      "分光取样",
      "分光比例",
      "入射光"
    ],
    "notes": "【仅查阅 · 讲义第7、8章】① 能量计两类：直接全吸收（烧蚀称量[淘汰]、被动吸收体热容型用吸收体温升 ΔT 和热容 M·C_p 反推吸收能量，锥腔考虑吸收率时 E = M·C_p·ΔT/f(λ) 与积分球全反射凸面镜保护 Q = ∑Q_N/α(λ)、主动冷却黑体吸收腔/主动水冷盘型、水流直接吸收体积吸收型 P = 4.19·V_m·C_p·ΔT、反射式大能量计如 5000 J 与积分球+光纤分纤器）与间接分光取样（只测支路，支路功率除以取样比反推总功率；1/1000 取样比偏移 0.001 可致 100% 灾难误差）；使用红线须低于损伤阈值 1/10，带毛玻璃能量计强吸收易炸裂。② 水吸收层：水流直接吸收热平衡 < 1 s；10.6 μm 远红外仅需 1 mm 水层吸收 99%，而 1.064 μm 近红外需 100 mm 水层。③ 提升性能：提测能三法（提换热、扩斑降功率密度、提损伤阈值）与提准四措（精准测温、减反射逸出、降热损失、电热等效校准）。④ 万瓦级功率计无直接基准时采用百瓦→千瓦→万瓦三级量值传递（逐级传递）与大口径分束器互换测量法，吸收损耗 A = P_入 - P_主 - P_分，扩展不确定度约 8%~9% (k=2)。",
    "source": "《激光器件及测试技术》7.2 & 8.2",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-surface-psd-roughness-1",
    "formulaId": "ref-surface-psd-roughness",
    "versionNumber": 1,
    "status": "published",
    "title": "光学表面中高频质量评价：三频段、NIF PSD 与 Ra/Rq (讲义 6.4)",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{低频}(>33\\text{mm: PV/RMS}) \\;\\cdot\\; \\text{中频}(0.12\\sim33\\text{mm: PSD/GRMS}) \\;\\cdot\\; \\text{高频}(<0.12\\text{mm: }R_a, R_q)",
    "displayText": "低频>33mm(PV/RMS/Zernike)、中频0.12~33mm(NIF PSD ≤ 1.05 ν⁻¹·⁵⁵)、高频<0.12mm(中线制唯一/白光/PGI光栅干涉)",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点5·粗糙度白光干涉仪与PSD",
    "keywords": [
      "功率谱密度",
      "PSD",
      "GRMS",
      "Ra",
      "Rq",
      "波纹度",
      "粗糙度",
      "白光干涉仪",
      "微米级起伏",
      "中频误差",
      "高频误差",
      "ICF",
      "Zernike",
      "Legendre",
      "中线制",
      "33 mm",
      "相位式光栅干涉",
      "轮廓采样线",
      "一维PSD",
      "PSD验收",
      "空间频率",
      "标准线",
      "采样间隔",
      "扫描长度",
      "采样长度",
      "频率分辨率",
      "周期性波纹",
      "面形RMS",
      "评定长度"
    ],
    "notes": "【仅查阅 · 板书重点5 & 讲义第6章】① 三频段严格界限：低频（空间周期 > 33 mm，频率 < 0.03 mm⁻¹）用 PV/RMS（圆域 Zernike、柱面/方形域 Legendre 多项式）评价；中频（0.12~33 mm）引发非线性小尺度自聚焦，用一维 PSD 曲线位于标准线下方判定合格，美国 NIF 标准要求 PSD(ν) ≤ 1.05 ν⁻¹·⁵⁵（取 20 条采样线）与 GRMS；高频（< 0.12 mm）用粗糙度 Ra（算术平均偏差）与 Rq（均方根偏差）评价。② 粗糙度基准中线制唯一而包络制不唯一，取样长度内至少含 5 个峰谷；接触式 PGI 轮廓仪用相位式光栅干涉法（±1 级衍射），非接触式白光干涉仪在零光程差位置干涉包络达峰值。③ 面形 RMS 汇总起伏幅度，PSD 展示空间频率分布，周期波纹可形成特征频率谱峰。单条采样线受局部位置和方向影响。可在 x、y 各取多条采样线，对每线作傅里叶变换计算 PSD，再按方向分别平均。④ 在规定频段内逐处与标准线上限比较，窄频带超过也判该频段不符合。采样间隔影响最高空间频率（奈奎斯特频率），扫描长度影响低频范围与频率分辨率。⑤ 比较 Ra 时应保持评定基准线、取样长度、评定长度和空间频带等条件一致。",
    "source": "《激光器件及测试技术》第6章 6.2~6.4 & 9.1",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-lidt-test-protocols-1",
    "formulaId": "ref-lidt-test-protocols",
    "versionNumber": 1,
    "status": "published",
    "title": "GB/T 16601 & GJB 1487 激光损伤阈值 1-on-1 / S-on-1 及采样规则",
    "subject": "激光器件及测试技术",
    "displayTex": "H_{\\text{th}} = -\\frac{b}{a},\\quad N_{\\text{ms}} = 5\\cdot\\text{Int}(1+\\lg S),\\quad \\text{点间距}>3d_T",
    "displayText": "1-on-1（每阶≥10独立点、点距>3d_T、脉冲波动<20%、H_th=-b/a）；军标取最大不损伤与最小损伤中值；消干涉(楔角/f≥50)",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点9·1-on-1/S-on-1阈值",
    "keywords": [
      "GB/T 16601",
      "1-on-1",
      "S-on-1",
      "R-on-1",
      "N-on-1",
      "光栅扫描",
      "损伤概率",
      "ISO 21254",
      "损伤判定",
      "Nomarski显微镜",
      "等离子体闪光",
      "永久性形貌",
      "3 倍",
      "3倍",
      "20%",
      "楔角",
      "中值",
      "最大不损伤",
      "最小二乘",
      "H_th",
      "总测试点数",
      "损伤点数",
      "损伤阈值试验",
      "累积损伤",
      "重复照射",
      "饱和点",
      "上升段",
      "全损伤",
      "零损伤概率"
    ],
    "notes": "【仅查阅 · GB/T 16601 & GJB 1487-92 & 讲义第4章】① 损伤分类为表面损伤与体损伤，同一能量密度及照射协议下，损伤概率 = 损伤点数 ÷ 总测试点数；五大测试协议包括 1-on-1（每点单发脉冲）、S-on-1（同一测试点用等能量密度、恒定间隔脉冲串照射，最多 S 发；如提前发生损伤即停并记录脉冲数，可测累积/孵化效应）、R-on-1（同点步进递增能量密度直至损伤）、N-on-1（同点多发脉冲逐步加载）与光栅扫描法（大面积逐行扫查薄弱缺陷点）。1-on-1 采样规范：每个能量台阶至少辐照 10 个独立未辐照测试点，相邻点中心距 > 3 倍光斑直径 d_T，脉冲间最大功率密度变化 < 20%；最小点数公式 N_ms = 5·Int(1 + lg S)；聚焦镜通光孔径 ≥ 3 倍光束、有效 f 数 ≥ 50，用微楔角/倾斜消除前后平行面干涉。线性最小二乘拟合 p = aH + b（或 p = a + bH）外推 0% 零损伤阈值 H_th = -截距/斜率。GB/T 16601.2 §4.2.4 要求线性外推到零损伤概率。若测得零损伤和全损伤，是否让饱和点进入拟合、是否只取概率上升段属于拟合口径，应在报告中注明所用数据点。② 高斯与平顶换算差异：同直径 D 下，高斯有效面积 A_eff = πD²/8 为平顶几何面积 πD²/4 的一半，因此高斯光束峰值能量/功率密度为同直径平顶光束的 2 倍。③ 国标与国军标定义区别：国标（GB/ISO）取拟合直线与横轴（0% 损伤概率）交点；军标 GJB 1487-92 方法114把未引起损伤的最大辐射能量与引起损伤的最小辐射能量取平均得到 E_th，再除以试验光斑面积得到 D_th。E_min(D) 是首次出现损伤的下界。“最小全损伤”是串讲口语，端点取平均无 50% 损伤概率含义。④ 损伤识别依据：在线激光散射突变探测 / 等离子体闪光光电探测，后处理配合 100×~200× Nomarski 微分干涉相衬显微镜或显微成像比较仪（SED）检查永久性形貌变化。",
    "source": "GJB 1487-1992 激光光学元件测试方法.pdf，PDF p35 方法114 式（20）–（21）；GB/T 16601.2-2017 同题名系列，PDF p8 §4.2.4/图1",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-lidt-online-comparison-1",
    "formulaId": "ref-lidt-online-comparison",
    "versionNumber": 1,
    "status": "published",
    "title": "激光损伤阈值测试光路八大部件与在线探测五大方法对比",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{在线显微镜(可靠/慢)} \\parallel \\text{散射(高灵敏)} \\parallel \\text{等离子体(ns快)} \\parallel \\text{光热偏折(预兆)} \\parallel \\text{瞬态压力(真空)}",
    "displayText": "GJB 1487 图 15 八大部件；五大在线方法：在线显微镜、散射探测、等离子体闪光、光热偏折/热透镜(测损伤前预兆)、瞬态压力感知(仅高真空)",
    "readOnlyReference": true,
    "examFocusWeight": 10,
    "examFocusTag": "板书重点9·损伤在线方法对比",
    "keywords": [
      "在线显微镜法",
      "在线显微成像",
      "显微损伤",
      "滤波片",
      "散射光探测法",
      "等离子体闪光法",
      "荧光探测",
      "反射率变化",
      "透射率变化",
      "光热偏折",
      "瞬态压力",
      "膜层强度",
      "摩擦",
      "GJB 1487",
      "激光损伤",
      "在线探测",
      "滤光片",
      "同轴照明",
      "环形照明",
      "动样品不动光",
      "优缺点",
      "散射探测",
      "杂散光",
      "样品损伤",
      "散射信号",
      "形貌变化"
    ],
    "notes": "【仅查阅 · 讲义第4章表 4.5-2 & 图 15 & GJB 1487】① 损伤测试装置八大核心部件：激光光源、连续衰减器、偏振分光取样器、光束诊断（能量计+CCD）、长焦距聚焦透镜、三维电动样品平移台（坚持“动样品不动光”原则确保安全并实现大面积扫描）、在线显微成像损伤探测系统（显微物镜前须加可见光滤光片/高反滤波片防止强激光损毁 CCD，配合同轴照明或环形光照明）、主控同步采集系统。② 常见 9 种激光损伤探测方法：散射探测（监测散射信号突变，灵敏且成本低；尘埃或杂散光可改变信号并导致误判）、等离子体热辐射/闪光（ns 快响应，对无闪光微损伤不敏）、荧光探测、反射率变化、透射率变化、在线显微镜法/显微在线成像（直接成像并核对表面形貌变化，可靠性高但费用高、反应时间慢约 10 ms）、光热偏折、热透镜效应（可测损伤前热畸变预兆）、瞬态压力感知（仅适于高真空）；后处理常配 Nomarski 显微镜或显微成像比较仪（测 SED）。③ 国军标膜层强度检验：采用标准摩擦头（早期手工用布擦拭）按规定次数（如 100 次）摩擦膜层，不损坏即为合格。",
    "source": "《激光器件及测试技术》第4章",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-board-coating-micro-analysis-1",
    "formulaId": "ref-board-coating-micro-analysis",
    "versionNumber": 1,
    "status": "published",
    "title": "光学镜片加工、全流程检测链、镀膜分类及纳米级微观表征设备（板书重点2）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{材料(SEM/质谱/拉曼/AFM)}\\to\\text{加工(切割/研磨/抛光/HF钝化)}\\to\\text{面形/应力/透反/损伤}\\to\\text{腔型系统测试}",
    "displayText": "全流程：SEM/质谱/拉曼/AFM→切割研磨抛光HF钝化(磁流变)→白光/Zygo干涉仪→应力→分光光度计→偏振/损伤→系统测试",
    "readOnlyReference": true,
    "examFocusWeight": 12,
    "examFocusTag": "板书重点2·加工镀膜与全流程表征",
    "keywords": [
      "全流程",
      "抛光",
      "研磨",
      "钝化",
      "氢氟酸",
      "磁流变",
      "亚表面",
      "镀膜",
      "增透膜",
      "反射膜",
      "部分透",
      "全透",
      "45°",
      "窄带",
      "宽带",
      "30 nm",
      "BRDF",
      "扫描电镜",
      "SEM",
      "质谱仪",
      "拉曼光谱仪",
      "原子力显微镜",
      "AFM",
      "Zygo",
      "分光光度计"
    ],
    "notes": "【仅查阅 · 板书重点2 & 全流程主线】① 全流程检验逻辑：4米国产 JGS1 无棱镜及材料加工前先用扫描电镜 SEM（微观形貌）、质谱仪与拉曼光谱（元素成分与真伪）、显微镜（微米划痕）及原子力显微镜 AFM（纳米微区）；加工采用切割 → 研磨 → 精密抛光（磁流变抛光/离子束清洗） → 氢氟酸 (HF) 钝化（消除亚表面缺陷这一卡脖子难题）；成品依次经白光干涉仪（Ra/Rq）、一维 BRDF 测表面反射特性与 Zygo 干涉仪（PV/RMS/PSD）、残余应力、分光光度计（透反射率）、偏振/损伤阈值后集成腔型开展系统测试。② 常见镀膜分类包括增透膜（减反/全透）、反射膜（高反膜）、部分透射/分光膜等；订制镀膜须明确 0° 正入射或 45° 斜入射及平行/垂直偏振防漏光；带宽分单点/窄带/宽带（宽带至少 30 nm，故 1064 nm 缺镜片时可用 1053 nm 顶替）。",
    "source": "《激光器件及测试技术》板书串讲重点2",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-board-modelocking-sesam-1",
    "formulaId": "ref-board-modelocking-sesam",
    "versionNumber": 1,
    "status": "published",
    "title": "皮秒/飞秒被动锁模与 SESAM 半导体可饱和吸收镜四大参数",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{锁模 (ps/fs)}\\;\\text{SESAM 核心参数}: \\{\\text{弛豫时间、调制深度、非饱和损耗、饱和通量}\\}",
    "displayText": "ps/fs 被动锁模元件 SESAM 四大物理参数：弛豫时间 τ_rec、调制深度 ΔR、非饱和损耗 ΔR_ns、饱和通量 F_sat",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点·锁模与SESAM参数",
    "keywords": [
      "锁模",
      "SESAM",
      "可饱和吸收体",
      "半导体可饱和吸收镜",
      "泵浦-探测",
      "恢复时间",
      "弛豫时间",
      "调制深度",
      "非饱和损耗",
      "饱和通量",
      "皮秒",
      "飞秒"
    ],
    "notes": "【仅查阅 · 板书重点（锁模与 SESAM）】皮秒、飞秒超短脉冲激光器广泛采用半导体可饱和吸收镜/可饱和吸收体（SESAM）实现自启动被动锁模。测试手段：采用泵浦-探测技术（Pump-Probe）测量恢复/弛豫时间，采用非线性测量装置测线性与非线性吸收率、饱和通量及调制深度。选型与表征须考核四大核心物理参量：① 弛豫时间/恢复时间（决定恢复速度与锁模稳定性，快慢双时间常数）；② 调制深度（可饱和吸收引发的最大反射率变化量 ΔR，决定脉冲压缩能力）；③ 非饱和损耗（即使完全漂白仍残留的插入损耗，越低越好以防发热损伤）；④ 饱和通量（使吸收饱和一半所需入射能量密度 F_sat，决定 Q-开关锁模抑制与开机门槛）。",
    "source": "《激光器件及测试技术》板书串讲锁模专项",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-board-optics-system-params-1",
    "formulaId": "ref-board-optics-system-params",
    "versionNumber": 1,
    "status": "published",
    "title": "光学元件与系统综合参数：中心偏、平行差、磁光隔离器及波片光程差（板书重点8）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{指标}: \\{\\text{焦距、曲率半径、中心偏、平行差、磁光隔离器、分辨力、散射损耗、光程差 }(\\lambda/2,\\;\\lambda/4)\\}",
    "displayText": "系统指标：焦距、曲率半径、中心偏、平行差、磁光隔离器、分辨力、散射损耗；波片光程差 λ/2（入射偏振与快轴夹 45° 时转 90°）与 λ/4（合适方位下线偏振与圆偏振互转）",
    "readOnlyReference": true,
    "examFocusWeight": 11,
    "examFocusTag": "板书重点8·光学系统综合指标",
    "keywords": [
      "焦距",
      "曲率半径",
      "中心偏",
      "平行差",
      "自准直",
      "反射像",
      "平行光管",
      "摩擦头",
      "磁光隔离器",
      "分辨力",
      "散射损耗",
      "波片光程差",
      "半波片",
      "1/4波片",
      "λ/2",
      "λ/4",
      "PBS",
      "偏振检测仪",
      "全斯托克斯"
    ],
    "notes": "【仅查阅 · 板书重点8与光学装调指标】① 几何与装调检验：中心偏差采用自准直反射像法观测双像十字叉丝重合度；平行差按 GJB 1487-92 区分角度范围——θ > 1′ 宜用自准直仪法（前后反射像偏离 y 除以 2nf′），θ < 1′ 宜用等厚平面干涉条纹法（θ = mλ/(2nD)）；分辨力用平行光管（物镜 f' 与 60 倍折射系统）+分辨率板标号 B 线宽读取；双光路分光比从 1/10 变 9/10 时读数乘 9 修正。② 波片光程差与散射：起偏/检偏器空测消光最大/最小读数 11/9，插入 λ/2 或 λ/4 波片旋转按 (I₁-I₂)/(I₁+I₂) 与余弦公式（m=0）求光程差；积分球散射损耗用光阱收直射光，经空测背景 I_a、样品信号 I_b 与标样修正求得。③ 系统防护与计量单位：膜层强度用标准摩擦头测试；磁光隔离器阻断自激振荡；波片采购区分 45° 与布儒斯特角；激光领域采用功率 (W) 与能量 (J)，不用照明学坎德拉 (cd)。",
    "source": "《激光器件及测试技术》板书串讲重点8",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  },
  {
    "revisionId": "rev-ref-board-spectrum-wavelength-linewidth-1",
    "formulaId": "ref-board-spectrum-wavelength-linewidth",
    "versionNumber": 1,
    "status": "published",
    "title": "激光光谱、波长与线宽测量：波长计(pm) vs 光谱仪(nm) 及四大测宽法（板书重点13）",
    "subject": "激光器件及测试技术",
    "displayTex": "\\text{精度}: \\text{波长计(pm)} \\gg \\text{光谱仪(nm)}\\quad|\\quad\\text{方法}: \\{\\text{1.光栅、2.F-P干涉仪(线宽)、3.迈克尔逊干涉仪、4.拍频外差}\\}",
    "displayText": "波长计（pm 级高精度）、光谱仪（nm 级宽谱）；四大测量法：1.光栅法、2.F-P 法布里-珀罗干涉仪（测极窄线宽）、3.迈克尔逊干涉仪、4.拍频外差法",
    "readOnlyReference": true,
    "examFocusWeight": 12,
    "examFocusTag": "板书重点13·光谱波长与线宽测量",
    "keywords": [
      "波长计",
      "光谱仪",
      "线宽",
      "谱宽",
      "光栅",
      "F-P",
      "法布里-珀罗",
      "迈克尔逊干涉仪",
      "拍频外差",
      "外差"
    ],
    "notes": "【仅查阅 · 板书重点13】① 波长测量设备精度区分：激光波长计基于多路/菲佐或迈克尔逊干涉条纹计数，精度高达皮米 (pm) 级甚至亚 pm 级，但仅测单点中心波长、不能测谱宽；常规光栅光谱仪分辨率通常在纳米 (nm) 到 0.01 nm 量级，可测宽谱与谱宽（商用全用光栅，棱镜已淘汰）。② 光谱与激光线宽四大经典测试方式：① 光栅色散法（宽带光谱）；② F-P（法布里-珀罗）干涉仪法（利用多光束干涉高精细度特性，专门测试 MHz~kHz 窄激光线宽；其自由光谱程 Δν_FSR = c/(2nL) 与腔长 L 成反比，腔精细度 F 主要取决于腔镜反射率）；③ 迈克尔逊干涉仪法（测纵模相干长度与光谱分布/FTIR）；④ 拍频外差法（将两束窄线宽激光混频拍频，突破光学衍射极限至 Hz~kHz 级超精细线宽测量）。",
    "source": "《激光器件及测试技术》板书串讲重点13",
    "slots": [],
    "solveForms": [],
    "conditions": [],
    "examples": []
  }
];

const ORDERED_KIND_IDS: string[] = ["frequency","wavelength","diameter","radius","distance","focal_length","area","time","speed","acceleration","mass","force","energy","power","irradiance","linear_power_density","fluence","brightness","angle","solid_angle","refractive_index","m2_factor","dimensionless","bpp","stress","stress_optic_const","birefringence_per_len","optical_path_diff","temperature_diff","specific_heat","mass_flow","voltage","current","resistance","capacitance","wavenumber"];
const ORDERED_UNIT_IDS: string[] = ["m","km","cm","mm","um","nm","pm","A_angstrom","m^2","cm^2","mm^2","s","ms","us","ns","ps","fs","min","h","Hz","kHz","MHz","GHz","THz","rad","mrad","urad","deg","arcmin","arcsec","sr","m/s","km/h","m/s^2","kg","g","N","J","mJ","uJ","kJ","eV","meV","keV","W","mW","uW","kW","MW","GW","TW","W/m^2","W/cm^2","mW/cm^2","kW/cm^2","MW/cm^2","GW/cm^2","W/m","W/cm","kW/cm","W/mm","J/m^2","kJ/m^2","J/cm^2","mJ/cm^2","W/(m^2·sr)","W/(cm^2·sr)","K","J/(kg·K)","J/(g·K)","kg/s","g/s","L/min","mL/min","L/s","J·s","V","mV","kV","A","mA","Ω","kΩ","MΩ","F","mF","uF","nF","pF","1","dB","%","ppm","m·rad","mm·mrad","m^2/N","m^2/kg","nm·cm/kg","Pa","kPa","MPa","kg/m^2","kg/cm^2","nm/cm","m^-1","cm^-1"];
const ORDERED_FORMULA_IDS: string[] = ["formula-optics-freq-vacuum","formula-optics-freq-medium","formula-laser-diffraction-limit","formula-laser-airy-radius","formula-laser-m2-factor","formula-laser-brightness","formula-laser-irradiance","formula-laser-od-goggles","formula-laser-lidt-linear","formula-laser-s-on-1-points","formula-laser-bpp","formula-laser-beta-factor","formula-laser-bq","formula-laser-far-field-div","formula-laser-fp-finesse","formula-laser-cavity-loss","formula-laser-pulse-power","formula-laser-fluence","formula-optics-rect-equiv-diam","formula-optics-double-reflection","formula-laser-gaussian-effective-area","formula-optics-spot-area","formula-laser-solid-angle","formula-laser-bpp-from-m2","formula-optics-stress-birefringence","formula-safety-goggle-od-trans","formula-safety-pulse-goggles","formula-metrology-nonuniformity","formula-metrology-indication-error","formula-laser-rayleigh","formula-laser-per","formula-laser-knife-edge","formula-laser-gaussian-prop","formula-laser-rayleigh-m2","formula-laser-crds-reflectivity","formula-optics-senarmont-stress","formula-laser-dop","formula-laser-strehl-ratio","formula-laser-pib","formula-laser-bq-ratio","formula-laser-duty-cycle","formula-laser-pulse-deconv","formula-laser-efficiency","formula-laser-power-stability","formula-laser-calorimeter","formula-safety-nohd","formula-metrology-uncertainty","formula-optics-photon-energy","formula-optics-fp-fsr","formula-optics-fresnel-normal","formula-optics-focused-spot","formula-optics-absorb-loss","formula-optics-grating-littrow","formula-laser-threshold-gain","formula-laser-photon-lifetime","formula-optics-wavefront-surface","formula-safety-goggle-diameter-scale","formula-laser-lidt-pulse-scaling","formula-laser-time-contrast","formula-metrology-nonlinearity","formula-laser-autocorr-deconv","formula-laser-tbp-bandwidth","formula-laser-dof-focal-waist","formula-optics-raman-shift","formula-optics-thin-lens","formula-optics-snell","formula-optics-brewster","formula-mech-newton2","formula-mech-kinematics","formula-mech-kinetic-energy","formula-circuit-ohm","formula-circuit-power","formula-laser-pointing-stability","formula-laser-lidar-range","formula-gjb-parallelism","formula-gjb-resolution","formula-gjb-waveplate-opd","formula-gjb-scattering-loss","formula-laser-capacitor-energy","formula-laser-linear-power-density","ref-surface-inspection-principles","ref-spectral-reflectance-monitoring","ref-stokes-poincare-measurement","ref-lidt-diagnostics-comparability","ref-calorimetry-response-and-loss","ref-near-field-quality-metrics","ref-beam-propagation-measurement","ref-electrical-pulse-measurement","ref-bpp-gaussian-reference","ref-uncertainty-evaluation","ref-pulse-energy-power-definitions","ref-surface-defects","ref-spectrophotometer","ref-transmittance-geometry","ref-polarization-forms","ref-lidt-online-microscope","ref-interferometer-pv-rms","ref-laser-characteristics","ref-longitudinal-mode","ref-ultrafast-pulse-width","ref-lidt-metrics","ref-high-power-meter","ref-far-field-beam-quality","ref-raman-scattering","ref-uv-laser-hazard","ref-scratch-rating-rules","ref-gb30863-goggles-guide","ref-gb7247-safety-classes","ref-jjg249-jjf2363-metrology","ref-gb41572-pulse-timing","ref-crds-vs-vw","ref-polarimetry-methods","ref-stress-test-methods","ref-beam-profile-methods","ref-high-energy-calorimetry","ref-surface-psd-roughness","ref-lidt-test-protocols","ref-laser-safety-examples","ref-vis-nir-laser-hazard","ref-ir-laser-hazard","ref-lidt-online-comparison","ref-board-mirror-substrates","ref-board-coating-micro-analysis","ref-board-laser-crystals","ref-board-modelocking-sesam","ref-board-optics-system-params","ref-board-spectrum-wavelength-linewidth","ref-board-lidar-3d-imaging"];
const ORDERED_REVISION_IDS: string[] = ["rev-formula-optics-freq-vacuum-1","rev-formula-optics-freq-medium-1","rev-formula-laser-diffraction-limit-1","rev-formula-laser-airy-radius-1","rev-formula-laser-m2-factor-1","rev-formula-laser-brightness-1","rev-formula-laser-irradiance-1","rev-formula-laser-od-goggles-1","rev-formula-laser-lidt-linear-1","rev-formula-laser-s-on-1-points-1","rev-formula-laser-bpp-1","rev-formula-laser-beta-factor-1","rev-formula-laser-bq-1","rev-formula-laser-far-field-div-1","rev-formula-laser-fp-finesse-1","rev-formula-laser-cavity-loss-1","rev-formula-laser-pulse-power-1","rev-formula-laser-fluence-1","rev-formula-optics-rect-equiv-diam-1","rev-formula-optics-double-reflection-1","rev-formula-laser-gaussian-effective-area-1","rev-formula-optics-spot-area-1","rev-formula-laser-solid-angle-1","rev-formula-laser-bpp-from-m2-1","rev-formula-optics-stress-birefringence-1","rev-formula-safety-goggle-od-trans-1","rev-formula-safety-pulse-goggles-1","rev-formula-metrology-nonuniformity-1","rev-formula-metrology-indication-error-1","rev-formula-laser-rayleigh-1","rev-formula-laser-per-1","rev-formula-laser-knife-edge-1","rev-formula-laser-gaussian-prop-1","rev-formula-laser-rayleigh-m2-1","rev-formula-laser-crds-reflectivity-1","rev-formula-optics-senarmont-stress-1","rev-formula-laser-dop-1","rev-formula-laser-strehl-ratio-1","rev-formula-laser-pib-1","rev-formula-laser-bq-ratio-1","rev-formula-laser-duty-cycle-1","rev-formula-laser-pulse-deconv-1","rev-formula-laser-efficiency-1","rev-formula-laser-power-stability-1","rev-formula-laser-calorimeter-1","rev-formula-safety-nohd-1","rev-formula-metrology-uncertainty-1","rev-formula-optics-photon-energy-1","rev-formula-optics-fp-fsr-1","rev-formula-optics-fresnel-normal-1","rev-formula-optics-focused-spot-1","rev-formula-optics-absorb-loss-1","rev-formula-optics-grating-littrow-1","rev-formula-laser-threshold-gain-1","rev-formula-laser-photon-lifetime-1","rev-formula-optics-wavefront-surface-1","rev-formula-safety-goggle-diameter-scale-1","rev-formula-laser-lidt-pulse-scaling-1","rev-formula-laser-time-contrast-1","rev-formula-metrology-nonlinearity-1","rev-formula-laser-autocorr-deconv-1","rev-formula-laser-tbp-bandwidth-1","rev-formula-laser-dof-focal-waist-1","rev-formula-optics-raman-shift-1","rev-formula-optics-thin-lens-1","rev-formula-optics-snell-1","rev-formula-optics-brewster-1","rev-formula-mech-newton2-1","rev-formula-mech-kinematics-1","rev-formula-mech-kinetic-energy-1","rev-formula-circuit-ohm-1","rev-formula-circuit-power-1","rev-formula-laser-pointing-stability-1","rev-formula-laser-lidar-range-1","rev-formula-gjb-parallelism-1","rev-formula-gjb-resolution-1","rev-formula-gjb-waveplate-opd-1","rev-formula-gjb-scattering-loss-1","rev-formula-laser-capacitor-energy-1","rev-formula-laser-linear-power-density-1","rev-ref-surface-inspection-principles-1","rev-ref-spectral-reflectance-monitoring-1","rev-ref-stokes-poincare-measurement-1","rev-ref-lidt-diagnostics-comparability-1","rev-ref-calorimetry-response-and-loss-1","rev-ref-near-field-quality-metrics-1","rev-ref-beam-propagation-measurement-1","rev-ref-electrical-pulse-measurement-1","rev-ref-bpp-gaussian-reference-1","rev-ref-uncertainty-evaluation-1","rev-ref-pulse-energy-power-definitions-1","rev-ref-surface-defects-1","rev-ref-spectrophotometer-1","rev-ref-transmittance-geometry-1","rev-ref-polarization-forms-1","rev-ref-lidt-online-microscope-1","rev-ref-interferometer-pv-rms-1","rev-ref-laser-characteristics-1","rev-ref-longitudinal-mode-1","rev-ref-ultrafast-pulse-width-1","rev-ref-lidt-metrics-1","rev-ref-high-power-meter-1","rev-ref-far-field-beam-quality-1","rev-ref-raman-scattering-1","rev-ref-uv-laser-hazard-1","rev-ref-scratch-rating-rules-1","rev-ref-gb30863-goggles-guide-1","rev-ref-gb7247-safety-classes-1","rev-ref-jjg249-jjf2363-metrology-1","rev-ref-gb41572-pulse-timing-1","rev-ref-crds-vs-vw-1","rev-ref-polarimetry-methods-1","rev-ref-stress-test-methods-1","rev-ref-beam-profile-methods-1","rev-ref-high-energy-calorimetry-1","rev-ref-surface-psd-roughness-1","rev-ref-lidt-test-protocols-1","rev-ref-laser-safety-examples-1","rev-ref-vis-nir-laser-hazard-1","rev-ref-ir-laser-hazard-1","rev-ref-lidt-online-comparison-1","rev-ref-board-mirror-substrates-1","rev-ref-board-coating-micro-analysis-1","rev-ref-board-laser-crystals-1","rev-ref-board-modelocking-sesam-1","rev-ref-board-optics-system-params-1","rev-ref-board-spectrum-wavelength-linewidth-1","rev-ref-board-lidar-3d-imaging-1"];

function sortByOrder<T>(items: T[], getKey: (item: T) => string, order: string[]): T[] {
  const idxMap = new Map(order.map((id, idx) => [id, idx]));
  return [...items].sort((a, b) => (idxMap.get(getKey(a)) ?? 999999) - (idxMap.get(getKey(b)) ?? 999999));
}

export function applyCoursePackV128Updates(input: {
  quantityKinds: QuantityKind[];
  units: UnitDefinition[];
  formulas: Formula[];
  revisions: FormulaRevision[];
}): {
  quantityKinds: QuantityKind[];
  units: UnitDefinition[];
  formulas: Formula[];
  revisions: FormulaRevision[];
} {
  const removedSet = new Set(REMOVED_FORMULA_IDS);
  const updatedRevMap = new Map(UPDATED_REVISIONS.map((r) => [r.revisionId, r]));

  const quantityKinds = sortByOrder([...input.quantityKinds, ...ADDED_QUANTITY_KINDS], (x) => x.kindId, ORDERED_KIND_IDS);
  const units = sortByOrder([...input.units, ...ADDED_UNITS], (x) => x.unitId, ORDERED_UNIT_IDS);
  const formulas = sortByOrder(
    [...input.formulas.filter((f) => !removedSet.has(f.formulaId)), ...ADDED_FORMULAS],
    (x) => x.formulaId,
    ORDERED_FORMULA_IDS,
  );
  const revisions = sortByOrder(
    [
      ...input.revisions
        .filter((r) => !removedSet.has(r.formulaId))
        .map((r) => updatedRevMap.get(r.revisionId) ?? r),
      ...ADDED_REVISIONS,
    ],
    (x) => x.revisionId,
    ORDERED_REVISION_IDS,
  );

  return { quantityKinds, units, formulas, revisions };
}
