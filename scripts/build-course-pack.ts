/**
 * 基于 data/《中国科学院大学课程讲义-激光器件及测试技术-外发.pdf》及三科基础物理条目，
 * 构建标准化的 FormulaPack v1 种子库：content/seeds/laser_course_pack.v1.json。
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  DimensionVector,
  Formula,
  FormulaPack,
  FormulaRevision,
  PhysicalConstant,
  QuantityAlias,
  QuantityKind,
  SemanticCategory,
  Slot,
  SolveForm,
  Condition,
  Example,
  UnitDefinition,
} from '../contracts/src/models.ts';
import { FORMULA_STATUS, SEMANTIC_CATEGORY, EXAMPLE_KIND } from '../contracts/src/models.ts';
import { computeFormulaPackChecksum } from '../storage/src/formula_store.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, '..', 'content', 'seeds', 'laser_course_pack.v1.json');
const NOW = '2026-11-26T20:15:00+08:00';

function dim(partial: Partial<DimensionVector> = {}): DimensionVector {
  return {
    length: partial.length ?? 0,
    mass: partial.mass ?? 0,
    time: partial.time ?? 0,
    current: partial.current ?? 0,
    temperature: partial.temperature ?? 0,
    amount: partial.amount ?? 0,
    luminousIntensity: partial.luminousIntensity ?? 0,
  };
}

const D_PLAIN = dim();
const D_LEN = dim({ length: 1 });
const D_AREA = dim({ length: 2 });
const D_TIME = dim({ time: 1 });
const D_FREQ = dim({ time: -1 });
const D_SPEED = dim({ length: 1, time: -1 });
const D_ACCEL = dim({ length: 1, time: -2 });
const D_MASS = dim({ mass: 1 });
const D_FORCE = dim({ length: 1, mass: 1, time: -2 });
const D_ENERGY = dim({ length: 2, mass: 1, time: -2 });
const D_POWER = dim({ length: 2, mass: 1, time: -3 });
const D_IRRAD = dim({ mass: 1, time: -3 }); // W/m^2 = kg/s^3
const D_FLUENCE = dim({ mass: 1, time: -2 }); // J/m^2 = kg/s^2
const D_VOLT = dim({ length: 2, mass: 1, time: -3, current: -1 });
const D_CURR = dim({ current: 1 });
const D_OHM = dim({ length: 2, mass: 1, time: -3, current: -2 });

const quantityKinds: QuantityKind[] = [
  { kindId: 'frequency', zhName: '频率', defaultSymbol: 'f', dimension: D_FREQ, semanticCategory: 'plain', canonicalUnitId: 'Hz' },
  { kindId: 'wavelength', zhName: '波长', defaultSymbol: 'λ', dimension: D_LEN, semanticCategory: 'plain', canonicalUnitId: 'm' },
  { kindId: 'diameter', zhName: '光束直径/孔径', defaultSymbol: 'd', dimension: D_LEN, semanticCategory: 'plain', canonicalUnitId: 'm' },
  { kindId: 'radius', zhName: '光斑半径/束腰半径', defaultSymbol: 'ω', dimension: D_LEN, semanticCategory: 'plain', canonicalUnitId: 'm' },
  { kindId: 'distance', zhName: '距离/位移/长度', defaultSymbol: 's', dimension: D_LEN, semanticCategory: 'plain', canonicalUnitId: 'm' },
  { kindId: 'focal_length', zhName: '焦距', defaultSymbol: "f'", dimension: D_LEN, semanticCategory: 'plain', canonicalUnitId: 'm' },
  { kindId: 'area', zhName: '面积', defaultSymbol: 'A', dimension: D_AREA, semanticCategory: 'plain', canonicalUnitId: 'm^2' },
  { kindId: 'time', zhName: '时间/脉宽', defaultSymbol: 't', dimension: D_TIME, semanticCategory: 'plain', canonicalUnitId: 's' },
  { kindId: 'speed', zhName: '速度/相速度', defaultSymbol: 'v', dimension: D_SPEED, semanticCategory: 'plain', canonicalUnitId: 'm/s' },
  { kindId: 'acceleration', zhName: '加速度', defaultSymbol: 'a', dimension: D_ACCEL, semanticCategory: 'plain', canonicalUnitId: 'm/s^2' },
  { kindId: 'mass', zhName: '质量', defaultSymbol: 'm', dimension: D_MASS, semanticCategory: 'plain', canonicalUnitId: 'kg' },
  { kindId: 'force', zhName: '力', defaultSymbol: 'F', dimension: D_FORCE, semanticCategory: 'plain', canonicalUnitId: 'N' },
  { kindId: 'energy', zhName: '能量', defaultSymbol: 'E', dimension: D_ENERGY, semanticCategory: 'plain', canonicalUnitId: 'J' },
  { kindId: 'power', zhName: '功率', defaultSymbol: 'P', dimension: D_POWER, semanticCategory: 'plain', canonicalUnitId: 'W' },
  { kindId: 'irradiance', zhName: '辐照度/功率密度', defaultSymbol: 'E', dimension: D_IRRAD, semanticCategory: 'plain', canonicalUnitId: 'W/m^2' },
  { kindId: 'fluence', zhName: '能量密度/损伤阈值', defaultSymbol: 'H', dimension: D_FLUENCE, semanticCategory: 'plain', canonicalUnitId: 'J/m^2' },
  { kindId: 'brightness', zhName: '亮度（辐亮度）', defaultSymbol: 'B', dimension: D_IRRAD, semanticCategory: 'plain', canonicalUnitId: 'W/(m^2·sr)' },
  { kindId: 'angle', zhName: '平面角/发散角', defaultSymbol: 'θ', dimension: D_PLAIN, semanticCategory: 'angle', canonicalUnitId: 'rad' },
  { kindId: 'solid_angle', zhName: '立体角', defaultSymbol: 'Ω', dimension: D_PLAIN, semanticCategory: 'plain', canonicalUnitId: 'sr' },
  { kindId: 'refractive_index', zhName: '折射率', defaultSymbol: 'n', dimension: D_PLAIN, semanticCategory: 'plain', canonicalUnitId: '1' },
  { kindId: 'm2_factor', zhName: '光束质量因子 M²', defaultSymbol: 'M²', dimension: D_PLAIN, semanticCategory: 'plain', canonicalUnitId: '1' },
  { kindId: 'dimensionless', zhName: '无量纲数/比值/光密度', defaultSymbol: 'x', dimension: D_PLAIN, semanticCategory: 'plain', canonicalUnitId: '1' },
  { kindId: 'bpp', zhName: '光束参数乘积 BPP', defaultSymbol: 'BPP', dimension: D_LEN, semanticCategory: 'plain', canonicalUnitId: 'm' },
  { kindId: 'voltage', zhName: '电压', defaultSymbol: 'U', dimension: D_VOLT, semanticCategory: 'plain', canonicalUnitId: 'V' },
  { kindId: 'current', zhName: '电流', defaultSymbol: 'I', dimension: D_CURR, semanticCategory: 'plain', canonicalUnitId: 'A' },
  { kindId: 'resistance', zhName: '电阻', defaultSymbol: 'R', dimension: D_OHM, semanticCategory: 'plain', canonicalUnitId: 'Ω' },
];

const units: UnitDefinition[] = [
  // 长度
  { unitId: 'm', symbol: 'm', zhAliases: ['米'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'm' },
  { unitId: 'km', symbol: 'km', zhAliases: ['千米', '公里'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1e3, offsetToCanonical: 0, canonicalUnitId: 'm' },
  { unitId: 'cm', symbol: 'cm', zhAliases: ['厘米'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1e-2, offsetToCanonical: 0, canonicalUnitId: 'm' },
  { unitId: 'mm', symbol: 'mm', zhAliases: ['毫米'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'm' },
  { unitId: 'um', symbol: 'μm', zhAliases: ['微米', 'um'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1e-6, offsetToCanonical: 0, canonicalUnitId: 'm' },
  { unitId: 'nm', symbol: 'nm', zhAliases: ['纳米'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1e-9, offsetToCanonical: 0, canonicalUnitId: 'm' },
  { unitId: 'pm', symbol: 'pm', zhAliases: ['皮米'], dimension: D_LEN, semanticCategory: 'plain', scaleToCanonical: 1e-12, offsetToCanonical: 0, canonicalUnitId: 'm' },
  // 面积
  { unitId: 'm^2', symbol: 'm^2', zhAliases: ['平方米', 'm²'], dimension: D_AREA, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'm^2' },
  { unitId: 'cm^2', symbol: 'cm^2', zhAliases: ['平方厘米', 'cm²'], dimension: D_AREA, semanticCategory: 'plain', scaleToCanonical: 1e-4, offsetToCanonical: 0, canonicalUnitId: 'm^2' },
  { unitId: 'mm^2', symbol: 'mm^2', zhAliases: ['平方毫米', 'mm²'], dimension: D_AREA, semanticCategory: 'plain', scaleToCanonical: 1e-6, offsetToCanonical: 0, canonicalUnitId: 'm^2' },
  // 时间
  { unitId: 's', symbol: 's', zhAliases: ['秒'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'ms', symbol: 'ms', zhAliases: ['毫秒'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'us', symbol: 'μs', zhAliases: ['微秒', 'us'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 1e-6, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'ns', symbol: 'ns', zhAliases: ['纳秒'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 1e-9, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'ps', symbol: 'ps', zhAliases: ['皮秒'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 1e-12, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'fs', symbol: 'fs', zhAliases: ['飞秒'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 1e-15, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'min', symbol: 'min', zhAliases: ['分钟'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 60, offsetToCanonical: 0, canonicalUnitId: 's' },
  { unitId: 'h', symbol: 'h', zhAliases: ['小时'], dimension: D_TIME, semanticCategory: 'plain', scaleToCanonical: 3600, offsetToCanonical: 0, canonicalUnitId: 's' },
  // 频率
  { unitId: 'Hz', symbol: 'Hz', zhAliases: ['赫兹'], dimension: D_FREQ, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'Hz' },
  { unitId: 'kHz', symbol: 'kHz', zhAliases: ['千赫'], dimension: D_FREQ, semanticCategory: 'plain', scaleToCanonical: 1e3, offsetToCanonical: 0, canonicalUnitId: 'Hz' },
  { unitId: 'MHz', symbol: 'MHz', zhAliases: ['兆赫'], dimension: D_FREQ, semanticCategory: 'plain', scaleToCanonical: 1e6, offsetToCanonical: 0, canonicalUnitId: 'Hz' },
  { unitId: 'GHz', symbol: 'GHz', zhAliases: ['吉赫'], dimension: D_FREQ, semanticCategory: 'plain', scaleToCanonical: 1e9, offsetToCanonical: 0, canonicalUnitId: 'Hz' },
  { unitId: 'THz', symbol: 'THz', zhAliases: ['太赫兹'], dimension: D_FREQ, semanticCategory: 'plain', scaleToCanonical: 1e12, offsetToCanonical: 0, canonicalUnitId: 'Hz' },
  // 角度（严格隔离于普通无量纲数）
  { unitId: 'rad', symbol: 'rad', zhAliases: ['弧度'], dimension: D_PLAIN, semanticCategory: 'angle', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'rad' },
  { unitId: 'mrad', symbol: 'mrad', zhAliases: ['毫弧度', 'mard'], dimension: D_PLAIN, semanticCategory: 'angle', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'rad' },
  { unitId: 'urad', symbol: 'μrad', zhAliases: ['微弧度', 'urad'], dimension: D_PLAIN, semanticCategory: 'angle', scaleToCanonical: 1e-6, offsetToCanonical: 0, canonicalUnitId: 'rad' },
  { unitId: 'deg', symbol: '°', zhAliases: ['度', 'deg'], dimension: D_PLAIN, semanticCategory: 'angle', scaleToCanonical: Math.PI / 180, offsetToCanonical: 0, canonicalUnitId: 'rad' },
  { unitId: 'sr', symbol: 'sr', zhAliases: ['球面度'], dimension: D_PLAIN, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'sr' },
  // 速度、加速度、质量、力
  { unitId: 'm/s', symbol: 'm/s', zhAliases: ['米/秒', '米每秒'], dimension: D_SPEED, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'm/s' },
  { unitId: 'km/h', symbol: 'km/h', zhAliases: ['千米/时', '公里/小时'], dimension: D_SPEED, semanticCategory: 'plain', scaleToCanonical: 1 / 3.6, offsetToCanonical: 0, canonicalUnitId: 'm/s' },
  { unitId: 'm/s^2', symbol: 'm/s^2', zhAliases: ['米每二次方秒', 'm/s²'], dimension: D_ACCEL, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'm/s^2' },
  { unitId: 'kg', symbol: 'kg', zhAliases: ['千克', '公斤'], dimension: D_MASS, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'kg' },
  { unitId: 'g', symbol: 'g', zhAliases: ['克'], dimension: D_MASS, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'kg' },
  { unitId: 'N', symbol: 'N', zhAliases: ['牛', '牛顿'], dimension: D_FORCE, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'N' },
  // 能量与功率（严格区分 mW 与 MW）
  { unitId: 'J', symbol: 'J', zhAliases: ['焦', '焦耳'], dimension: D_ENERGY, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'J' },
  { unitId: 'mJ', symbol: 'mJ', zhAliases: ['毫焦'], dimension: D_ENERGY, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'J' },
  { unitId: 'uJ', symbol: 'μJ', zhAliases: ['微焦', 'uJ'], dimension: D_ENERGY, semanticCategory: 'plain', scaleToCanonical: 1e-6, offsetToCanonical: 0, canonicalUnitId: 'J' },
  { unitId: 'kJ', symbol: 'kJ', zhAliases: ['千焦'], dimension: D_ENERGY, semanticCategory: 'plain', scaleToCanonical: 1e3, offsetToCanonical: 0, canonicalUnitId: 'J' },
  { unitId: 'W', symbol: 'W', zhAliases: ['瓦', '瓦特'], dimension: D_POWER, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'W' },
  { unitId: 'mW', symbol: 'mW', zhAliases: ['毫瓦'], dimension: D_POWER, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'W' },
  { unitId: 'uW', symbol: 'μW', zhAliases: ['微瓦', 'uW'], dimension: D_POWER, semanticCategory: 'plain', scaleToCanonical: 1e-6, offsetToCanonical: 0, canonicalUnitId: 'W' },
  { unitId: 'kW', symbol: 'kW', zhAliases: ['千瓦'], dimension: D_POWER, semanticCategory: 'plain', scaleToCanonical: 1e3, offsetToCanonical: 0, canonicalUnitId: 'W' },
  { unitId: 'MW', symbol: 'MW', zhAliases: ['兆瓦'], dimension: D_POWER, semanticCategory: 'plain', scaleToCanonical: 1e6, offsetToCanonical: 0, canonicalUnitId: 'W' },
  // 辐照度、能量密度、亮度
  { unitId: 'W/m^2', symbol: 'W/m^2', zhAliases: ['W/m²', '瓦每平方米'], dimension: D_IRRAD, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'W/m^2' },
  { unitId: 'W/cm^2', symbol: 'W/cm^2', zhAliases: ['W/cm²'], dimension: D_IRRAD, semanticCategory: 'plain', scaleToCanonical: 1e4, offsetToCanonical: 0, canonicalUnitId: 'W/m^2' },
  { unitId: 'mW/cm^2', symbol: 'mW/cm^2', zhAliases: ['mW/cm²'], dimension: D_IRRAD, semanticCategory: 'plain', scaleToCanonical: 10, offsetToCanonical: 0, canonicalUnitId: 'W/m^2' },
  { unitId: 'kW/cm^2', symbol: 'kW/cm^2', zhAliases: ['kW/cm²'], dimension: D_IRRAD, semanticCategory: 'plain', scaleToCanonical: 1e7, offsetToCanonical: 0, canonicalUnitId: 'W/m^2' },
  { unitId: 'J/m^2', symbol: 'J/m^2', zhAliases: ['J/m²'], dimension: D_FLUENCE, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'J/m^2' },
  { unitId: 'J/cm^2', symbol: 'J/cm^2', zhAliases: ['J/cm²'], dimension: D_FLUENCE, semanticCategory: 'plain', scaleToCanonical: 1e4, offsetToCanonical: 0, canonicalUnitId: 'J/m^2' },
  { unitId: 'mJ/cm^2', symbol: 'mJ/cm^2', zhAliases: ['mJ/cm²'], dimension: D_FLUENCE, semanticCategory: 'plain', scaleToCanonical: 10, offsetToCanonical: 0, canonicalUnitId: 'J/m^2' },
  { unitId: 'W/(m^2·sr)', symbol: 'W/(m^2·sr)', zhAliases: ['W/(m²·sr)'], dimension: D_IRRAD, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'W/(m^2·sr)' },
  { unitId: 'W/(cm^2·sr)', symbol: 'W/(cm^2·sr)', zhAliases: ['W/(cm²·sr)'], dimension: D_IRRAD, semanticCategory: 'plain', scaleToCanonical: 1e4, offsetToCanonical: 0, canonicalUnitId: 'W/(m^2·sr)' },
  // 电学
  { unitId: 'V', symbol: 'V', zhAliases: ['伏', '伏特'], dimension: D_VOLT, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'V' },
  { unitId: 'mV', symbol: 'mV', zhAliases: ['毫伏'], dimension: D_VOLT, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'V' },
  { unitId: 'kV', symbol: 'kV', zhAliases: ['千伏'], dimension: D_VOLT, semanticCategory: 'plain', scaleToCanonical: 1e3, offsetToCanonical: 0, canonicalUnitId: 'V' },
  { unitId: 'A', symbol: 'A', zhAliases: ['安', '安培'], dimension: D_CURR, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'A' },
  { unitId: 'mA', symbol: 'mA', zhAliases: ['毫安'], dimension: D_CURR, semanticCategory: 'plain', scaleToCanonical: 1e-3, offsetToCanonical: 0, canonicalUnitId: 'A' },
  { unitId: 'Ω', symbol: 'Ω', zhAliases: ['欧', '欧姆', 'ohm'], dimension: D_OHM, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'Ω' },
  { unitId: 'kΩ', symbol: 'kΩ', zhAliases: ['千欧', 'kohm'], dimension: D_OHM, semanticCategory: 'plain', scaleToCanonical: 1e3, offsetToCanonical: 0, canonicalUnitId: 'Ω' },
  { unitId: 'MΩ', symbol: 'MΩ', zhAliases: ['兆欧', 'Mohm'], dimension: D_OHM, semanticCategory: 'plain', scaleToCanonical: 1e6, offsetToCanonical: 0, canonicalUnitId: 'Ω' },
  // 无量纲
  { unitId: '1', symbol: '1', zhAliases: ['无量纲', '倍'], dimension: D_PLAIN, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: '1' },
  { unitId: 'dB', symbol: 'dB', zhAliases: ['分贝'], dimension: D_PLAIN, semanticCategory: 'plain', scaleToCanonical: 1, offsetToCanonical: 0, canonicalUnitId: 'dB' },
];

const constants: PhysicalConstant[] = [
  { constantId: 'const-c', symbol: 'c', zhName: '真空光速', value: 299792458, unitId: 'm/s', kindId: 'speed', source: 'BIPM SI 定义精确值', version: '2019-SI' },
  { constantId: 'const-pi', symbol: 'pi', zhName: '圆周率 π', value: Math.PI, unitId: '1', kindId: 'dimensionless', source: '数学常数', version: 'exact' },
  { constantId: 'const-h', symbol: 'h', zhName: '普朗克常量', value: 6.62607015e-34, unitId: 'J', kindId: 'dimensionless', source: 'BIPM SI 定义精确值 (J·s)', version: '2019-SI' },
  { constantId: 'const-g', symbol: 'g', zhName: '标准重力加速度', value: 9.8, unitId: 'm/s^2', kindId: 'acceleration', source: '常规教学近似', version: 'std' },
  { constantId: 'const-mpe-uva-cw', symbol: 'MPE_UVA', zhName: '315~400nm连续激光眼最大允许照射量(长期)', value: 10, unitId: 'W/m^2', kindId: 'irradiance', source: 'GB 7247.1 / IEC 60825-1 (1 mW/cm² = 10 W/m²)', version: 'GB7247.1' },
];

const aliases: QuantityAlias[] = [
  { aliasId: 'al-freq-1', kindId: 'frequency', term: '频率', exactMatch: true },
  { aliasId: 'al-freq-2', kindId: 'frequency', term: '重复频率', exactMatch: true },
  { aliasId: 'al-freq-3', kindId: 'frequency', term: '每秒振动多少次', exactMatch: false },
  { aliasId: 'al-wl-1', kindId: 'wavelength', term: '波长', exactMatch: true },
  { aliasId: 'al-wl-2', kindId: 'wavelength', term: '真空波长', exactMatch: true },
  { aliasId: 'al-wl-3', kindId: 'wavelength', term: 'λ', exactMatch: true },
  { aliasId: 'al-diam-1', kindId: 'diameter', term: '束腰直径', exactMatch: true },
  { aliasId: 'al-diam-2', kindId: 'diameter', term: '光束直径', exactMatch: true },
  { aliasId: 'al-diam-3', kindId: 'diameter', term: '输出孔径', exactMatch: true },
  { aliasId: 'al-diam-4', kindId: 'diameter', term: '孔径', exactMatch: true },
  { aliasId: 'al-rad-1', kindId: 'radius', term: '束腰半径', exactMatch: true },
  { aliasId: 'al-rad-2', kindId: 'radius', term: '光斑半径', exactMatch: true },
  { aliasId: 'al-ang-1', kindId: 'angle', term: '发散角', exactMatch: true },
  { aliasId: 'al-ang-2', kindId: 'angle', term: '衍射极限', exactMatch: true },
  { aliasId: 'al-ang-3', kindId: 'angle', term: 'θ', exactMatch: true },
  { aliasId: 'al-m2-1', kindId: 'm2_factor', term: 'M2', exactMatch: true },
  { aliasId: 'al-m2-2', kindId: 'm2_factor', term: 'M²', exactMatch: true },
  { aliasId: 'al-m2-3', kindId: 'm2_factor', term: '光束质量因子', exactMatch: true },
  { aliasId: 'al-bri-1', kindId: 'brightness', term: '亮度', exactMatch: true },
  { aliasId: 'al-bri-2', kindId: 'brightness', term: '辐亮度', exactMatch: true },
  { aliasId: 'al-pwr-1', kindId: 'power', term: '功率', exactMatch: true },
  { aliasId: 'al-pwr-2', kindId: 'power', term: '平均功率', exactMatch: true },
  { aliasId: 'al-pwr-3', kindId: 'power', term: '输出功率', exactMatch: true },
  { aliasId: 'al-irr-1', kindId: 'irradiance', term: '功率密度', exactMatch: true },
  { aliasId: 'al-irr-2', kindId: 'irradiance', term: '辐照度', exactMatch: true },
  { aliasId: 'al-flu-1', kindId: 'fluence', term: '能量密度', exactMatch: true },
  { aliasId: 'al-flu-2', kindId: 'fluence', term: '损伤阈值', exactMatch: true },
  { aliasId: 'al-dim-1', kindId: 'dimensionless', term: 'OD', exactMatch: true },
  { aliasId: 'al-dim-2', kindId: 'dimensionless', term: '光密度', exactMatch: true },
  { aliasId: 'al-dim-3', kindId: 'dimensionless', term: '精细度', exactMatch: true },
  { aliasId: 'al-fl-1', kindId: 'focal_length', term: '焦距', exactMatch: true },
  { aliasId: 'al-frc-1', kindId: 'force', term: '力', exactMatch: true },
  { aliasId: 'al-spd-1', kindId: 'speed', term: '速度', exactMatch: true },
  { aliasId: 'al-spd-2', kindId: 'speed', term: '相速度', exactMatch: true },
  { aliasId: 'al-ri-1', kindId: 'refractive_index', term: '折射率', exactMatch: true },
  { aliasId: 'al-vlt-1', kindId: 'voltage', term: '电压', exactMatch: true },
  { aliasId: 'al-cur-1', kindId: 'current', term: '电流', exactMatch: true },
  { aliasId: 'al-res-1', kindId: 'resistance', term: '电阻', exactMatch: true },
];

interface FormulaBuilderSpec {
  id: string;
  title: string;
  subject: string;
  displayTex: string;
  displayText: string;
  readOnlyReference?: boolean;
  keywords: string[];
  notes: string;
  source: string;
  slots?: Array<Omit<Slot, 'revisionId'>>;
  solveForms?: Array<Omit<SolveForm, 'revisionId'>>;
  conditions?: Array<Omit<Condition, 'revisionId'>>;
  examples?: Array<Omit<Example, 'revisionId'>>;
}

const formulas: Formula[] = [];
const revisions: FormulaRevision[] = [];

function addEntry(spec: FormulaBuilderSpec): void {
  const revId = `rev-${spec.id}-1`;
  formulas.push({
    formulaId: spec.id,
    publishedRevisionId: revId,
    latestDraftRevisionId: null,
    status: FORMULA_STATUS.PUBLISHED,
    createdAt: NOW,
    updatedAt: NOW,
  });
  revisions.push({
    revisionId: revId,
    formulaId: spec.id,
    versionNumber: 1,
    status: FORMULA_STATUS.PUBLISHED,
    title: spec.title,
    subject: spec.subject,
    displayTex: spec.displayTex,
    displayText: spec.displayText,
    readOnlyReference: Boolean(spec.readOnlyReference),
    keywords: spec.keywords,
    notes: spec.notes,
    source: spec.source,
    slots: (spec.slots ?? []).map((s) => ({ ...s, revisionId: revId })),
    solveForms: (spec.solveForms ?? []).map((sf) => ({ ...sf, revisionId: revId })),
    conditions: (spec.conditions ?? []).map((c) => ({ ...c, revisionId: revId })),
    examples: (spec.examples ?? []).map((ex) => ({ ...ex, revisionId: revId })),
  });
}

// ==================== 1. 基础光学与 M0 核心条目 ====================

addEntry({
  id: 'formula-optics-freq-vacuum',
  title: '由真空波长求频率',
  subject: '基础光学',
  displayTex: 'f = \\frac{c}{\\lambda_0}',
  displayText: 'f = c / λ₀',
  keywords: ['光学', '单色光', '真空波长', '频率', 'λ', 'f', '光速'],
  notes: '确认波长是在真空中定义；常量 c = 299792458 m/s。',
  source: '基础光学 / BIPM SI 定义',
  slots: [
    { slotId: 'slot-f', localVarId: 'f', displaySymbol: 'f', kindId: 'frequency', definition: '单色光频率', canonicalUnitId: 'Hz', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-lambda0', localVarId: 'w', displaySymbol: 'λ₀', kindId: 'wavelength', definition: '光在真空中的波长', referenceMedium: 'vacuum', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-vac-to-freq',
      title: '由真空波长求频率',
      targetSlotId: 'slot-f',
      inputSlotIds: ['slot-lambda0'],
      constantIds: ['const-c'],
      rhs: 'c / w',
      guards: ['w > 0', 'referenceMedium == vacuum'],
      stepTemplates: ['① 选择 f = c / λ₀', '② 将 λ₀ 换算为米 (m)', '③ 用光速 c 除以 λ₀ 得频率 f (Hz)'],
      reviewed: true,
    },
  ],
  conditions: [
    {
      conditionId: 'cond-vac-medium',
      targetSlotId: 'slot-lambda0',
      predicate: { type: 'slot_medium_equals', targetSlotId: 'slot-lambda0', expectedMedium: 'vacuum' },
      required: true,
      promptText: '这是该光的真空波长，还是在某种介质中测得的波长？',
      conflictText: '已知波长为介质中测得的波长，不能直接套用真空波长公式 f = c / λ₀。',
    },
  ],
  examples: [
    {
      exampleId: 'ex-vac-500nm',
      solveFormId: 'sf-vac-to-freq',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '某单色光的真空波长为 500.0 nm，求频率。',
      knownInputs: { 'slot-lambda0': { value: 500.0, unitId: 'nm' } },
      targetKindId: 'frequency',
      expectedValue: 599584916000000,
      expectedUnitId: 'Hz',
      tolerance: 1e9,
      expectedStatus: 'computable',
      notes: '500.0 nm → 5.996 × 10^14 Hz',
    },
  ],
});

addEntry({
  id: 'formula-optics-freq-medium',
  title: '由介质波长求频率',
  subject: '基础光学',
  displayTex: 'f = \\frac{v_p}{\\lambda} = \\frac{c}{n\\lambda}',
  displayText: 'f = v_p / λ = c / (n·λ)',
  keywords: ['光学', '介质波长', '玻璃', '相速度', '折射率', '频率', 'λ', 'v_p', 'n'],
  notes: '光进入介质后频率不变，波长缩短，需已知介质相速度 v_p 或相位折射率 n。',
  source: '基础光学',
  slots: [
    { slotId: 'slot-med-f', localVarId: 'f', displaySymbol: 'f', kindId: 'frequency', definition: '单色光频率', canonicalUnitId: 'Hz', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-med-lambda', localVarId: 'w', displaySymbol: 'λ', kindId: 'wavelength', definition: '光在介质中的波长', referenceMedium: 'medium', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
    { slotId: 'slot-med-vp', localVarId: 'vp', displaySymbol: 'v_p', kindId: 'speed', definition: '介质中的相速度', referenceMedium: 'medium', canonicalUnitId: 'm/s', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-med-n', localVarId: 'n', displaySymbol: 'n', kindId: 'refractive_index', definition: '介质相位折射率', referenceMedium: 'medium', canonicalUnitId: '1', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-med-vp',
      title: '补充相速度 v_p，用 f = v_p / λ',
      targetSlotId: 'slot-med-f',
      inputSlotIds: ['slot-med-lambda', 'slot-med-vp'],
      constantIds: [],
      rhs: 'vp / w',
      guards: ['w > 0', 'vp > 0'],
      stepTemplates: ['① 选择 f = v_p / λ', '② 换算 λ 与 v_p 到 SI 单位', '③ 计算 v_p / λ'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-med-n',
      title: '补充相位折射率 n，用 f = c / (nλ)',
      targetSlotId: 'slot-med-f',
      inputSlotIds: ['slot-med-lambda', 'slot-med-n'],
      constantIds: ['const-c'],
      rhs: 'c / (n * w)',
      guards: ['w > 0', 'n > 0'],
      stepTemplates: ['① 选择 f = c / (n·λ)', '② 换算 λ 到 m', '③ 计算 c / (n·λ)'],
      reviewed: true,
    },
  ],
  conditions: [
    {
      conditionId: 'cond-med-medium',
      targetSlotId: 'slot-med-lambda',
      predicate: { type: 'slot_medium_equals', targetSlotId: 'slot-med-lambda', expectedMedium: 'medium' },
      required: true,
      promptText: '确认该波长是在介质中测得的波长。',
      conflictText: '该波长为真空波长，请使用真空波长公式。',
    },
  ],
  examples: [
    {
      exampleId: 'ex-med-n15',
      solveFormId: 'sf-med-n',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '测得光在折射率 n=1.5 的玻璃中的波长为 500.0 nm，求频率。',
      knownInputs: { 'slot-med-lambda': { value: 500.0, unitId: 'nm' }, 'slot-med-n': { value: 1.5, unitId: '1' } },
      targetKindId: 'frequency',
      expectedValue: 599584916000000 / 1.5,
      expectedUnitId: 'Hz',
      tolerance: 1e9,
      expectedStatus: 'computable',
      notes: '3.997 × 10^14 Hz',
    },
  ],
});

// ==================== 2. 《激光器件及测试技术》可计算核心公式 ====================

addEntry({
  id: 'formula-laser-diffraction-limit',
  title: '激光衍射极限发散角',
  subject: '激光器件及测试技术',
  displayTex: '\\theta_{\\text{diff}} = \\frac{\\lambda}{D}\\quad (\\text{圆孔艾里角半径 } 1.22\\frac{\\lambda}{D})',
  displayText: 'θ = λ / D（圆孔艾里斑角半径 1.22·λ / D）',
  keywords: ['衍射极限', '最小发散角', '光腔输出孔径', 'He-Ne', '光束发散角', 'λ', 'D'],
  notes: '工程估算常用 θ ≈ λ/D（单位 rad，1 rad = 1000 mrad）；圆孔夫琅禾费衍射艾里斑第一暗环半角为 1.22λ/D。',
  source: '《激光器件及测试技术》第9章 / 2025-2026期末选择题6',
  slots: [
    { slotId: 'slot-dl-theta', localVarId: 'theta', displaySymbol: 'θ', kindId: 'angle', definition: '衍射极限发散角', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-dl-lambda', localVarId: 'w', displaySymbol: 'λ', kindId: 'wavelength', definition: '激光波长', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-dl-d', localVarId: 'd', displaySymbol: 'D', kindId: 'diameter', definition: '光腔输出孔径/光束直径', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-dl-basic',
      title: '基本衍射极限 θ = λ / D',
      targetSlotId: 'slot-dl-theta',
      inputSlotIds: ['slot-dl-lambda', 'slot-dl-d'],
      constantIds: [],
      rhs: 'w / d',
      guards: ['w > 0', 'd > 0'],
      stepTemplates: ['① 选择 θ = λ / D', '② 将波长 λ 与孔径 D 统一换算为 m', '③ 计算 λ / D（结果单位为 rad，乘 1000 即为 mrad）'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-dl-airy',
      title: '圆孔艾里斑衍射极限 θ_A = 1.22 · λ / D',
      targetSlotId: 'slot-dl-theta',
      inputSlotIds: ['slot-dl-lambda', 'slot-dl-d'],
      constantIds: [],
      rhs: '1.22 * w / d',
      guards: ['w > 0', 'd > 0'],
      stepTemplates: ['① 选择 θ_A = 1.22·λ / D', '② 统一换算为 m', '③ 计算 1.22·λ / D (rad)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-hene-diff',
      solveFormId: 'sf-dl-basic',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: 'He-Ne 激光器，波长 632.8 nm，光腔输出孔径 3.5 mm，求衍射极限。',
      knownInputs: { 'slot-dl-lambda': { value: 632.8, unitId: 'nm' }, 'slot-dl-d': { value: 3.5, unitId: 'mm' } },
      targetKindId: 'angle',
      expectedValue: 632.8e-9 / 3.5e-3,
      expectedUnitId: 'rad',
      tolerance: 1e-7,
      expectedStatus: 'computable',
      notes: '约 1.808×10^-4 rad = 0.1808 mrad ≈ 1.8×10^-1 mrad',
    },
  ],
});

addEntry({
  id: 'formula-laser-airy-radius',
  title: '透镜聚焦艾里斑半径',
  subject: '激光器件及测试技术',
  displayTex: '\\omega_A = 0.61 \\frac{f \\lambda}{\\omega_0}',
  displayText: 'ω_A = 0.61 · f · λ / ω₀',
  keywords: ['艾里斑', '聚焦光斑', '衍射极限', '透镜焦距', '讲义9.2'],
  notes: '均匀平面波经直径 2ω₀ 光阑与焦距 f 的透镜聚焦后的艾里斑半径。',
  source: '《激光器件及测试技术》讲义 9.2',
  slots: [
    { slotId: 'slot-airy-wa', localVarId: 'wa', displaySymbol: 'ω_A', kindId: 'radius', definition: '聚焦艾里斑半径', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-airy-f', localVarId: 'f', displaySymbol: 'f', kindId: 'focal_length', definition: '聚焦透镜焦距', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-airy-w', localVarId: 'w', displaySymbol: 'λ', kindId: 'wavelength', definition: '波长', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-airy-w0', localVarId: 'w0', displaySymbol: 'ω₀', kindId: 'radius', definition: '入射光阑半宽', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-airy-wa',
      title: '求聚焦艾里斑半径 ω_A',
      targetSlotId: 'slot-airy-wa',
      inputSlotIds: ['slot-airy-f', 'slot-airy-w', 'slot-airy-w0'],
      constantIds: [],
      rhs: '0.61 * f * w / w0',
      guards: ['w0 > 0'],
      stepTemplates: ['① 选择 ω_A = 0.61·f·λ / ω₀', '② 统一换算为 m 后代入'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-airy-1',
      solveFormId: 'sf-airy-wa',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '波长 1064 nm，光阑半宽 5 mm，透镜焦距 100 mm，求聚焦艾里斑半径。',
      knownInputs: { 'slot-airy-f': { value: 100, unitId: 'mm' }, 'slot-airy-w': { value: 1064, unitId: 'nm' }, 'slot-airy-w0': { value: 5, unitId: 'mm' } },
      targetKindId: 'radius',
      expectedValue: 0.61 * 0.1 * 1064e-9 / 0.005,
      expectedUnitId: 'm',
      tolerance: 1e-8,
      expectedStatus: 'computable',
      notes: '约 12.98 μm',
    },
  ],
});

addEntry({
  id: 'formula-laser-m2-factor',
  title: '光束质量因子 M² (GB/T 15175-2012)',
  subject: '激光器件及测试技术',
  displayTex: 'M^2 = \\frac{\\pi d_0 \\theta_{\\text{half}}}{2\\lambda} = \\frac{\\pi d_0 \\Theta_{\\text{full}}}{4\\lambda} = \\frac{\\pi \\omega_0 \\theta_{\\text{half}}}{\\lambda}',
  displayText: 'M² = π·d₀·θ(半角) / (2λ) = π·d₀·Θ(全角) / (4λ)',
  keywords: ['M2', 'M²', '光束质量因子', '光束传输因子', '束腰直径', '发散角', '半角', '全角', 'GB/T 15175'],
  notes: '务必区分发散角是半角 θ 还是全角 Θ（Θ = 2θ），以及束腰给出的是直径 d₀ 还是半径 ω₀（d₀ = 2ω₀）。理论基模高斯光束 M² = 1。',
  source: '《激光器件及测试技术》9.3 / GB/T 15175-2012',
  slots: [
    { slotId: 'slot-m2-val', localVarId: 'm2', displaySymbol: 'M²', kindId: 'm2_factor', definition: '光束质量因子', canonicalUnitId: '1', domain: { min: 1, minInclusive: true } },
    { slotId: 'slot-m2-d0', localVarId: 'd0', displaySymbol: 'd₀', kindId: 'diameter', definition: '束腰直径', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-m2-theta', localVarId: 'theta', displaySymbol: 'θ', kindId: 'angle', definition: '远场半角发散角', objectRole: 'half_angle', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-m2-theta-full', localVarId: 'theta_full', displaySymbol: 'Θ', kindId: 'angle', definition: '远场全角发散角', objectRole: 'full_angle', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-m2-lambda', localVarId: 'w', displaySymbol: 'λ', kindId: 'wavelength', definition: '激光波长', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-m2-half-diam',
      title: '已知束腰直径 d₀ 与半角发散角 θ：M² = π·d₀·θ / (2λ)',
      targetSlotId: 'slot-m2-val',
      inputSlotIds: ['slot-m2-d0', 'slot-m2-theta', 'slot-m2-lambda'],
      constantIds: ['const-pi'],
      rhs: 'pi * d0 * theta / (2 * w)',
      guards: ['d0 > 0', 'theta > 0', 'w > 0'],
      stepTemplates: ['确认已知量为束腰直径 d₀ 与半角发散角 θ，选用 M² = π·d₀·θ / (2λ)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-m2-full-diam',
      title: '已知束腰直径 d₀ 与全角发散角 Θ：M² = π·d₀·Θ / (4λ)',
      targetSlotId: 'slot-m2-val',
      inputSlotIds: ['slot-m2-d0', 'slot-m2-theta-full', 'slot-m2-lambda'],
      constantIds: ['const-pi'],
      rhs: 'pi * d0 * theta_full / (4 * w)',
      guards: ['d0 > 0', 'theta_full > 0', 'w > 0'],
      stepTemplates: ['确认已知量为远场全角发散角 Θ（Θ = 2θ），选用全角公式 M² = π·d₀·Θ / (4λ)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-m2-exam',
      solveFormId: 'sf-m2-half-diam',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '波长 λ=0.63 μm，束腰直径 d₀=1 mm，半角发散角 θ=1.5 mrad，计算 M²。',
      knownInputs: {
        'slot-m2-lambda': { value: 0.63, unitId: 'um' },
        'slot-m2-d0': { value: 1, unitId: 'mm' },
        'slot-m2-theta': { value: 1.5, unitId: 'mrad' },
      },
      targetKindId: 'm2_factor',
      expectedValue: (Math.PI * 1e-3 * 1.5e-3) / (2 * 0.63e-6),
      expectedUnitId: '1',
      tolerance: 1e-3,
      expectedStatus: 'computable',
      notes: 'M² ≈ 3.740',
    },
  ],
});

addEntry({
  id: 'formula-laser-brightness',
  title: '激光束亮度（辐亮度）',
  subject: '激光器件及测试技术',
  displayTex: 'B = \\frac{P}{A \\Omega} = \\frac{4 P}{\\pi^2 d_0^2 \\theta_{\\text{half}}^2} = \\frac{16 P}{\\pi^2 d_0^2 \\Theta_{\\text{full}}^2}',
  displayText: 'B = P / (A·Ω) = 4·P / (π²·d₀²·θ_half²) = 16·P / (π²·d₀²·Θ_full²)',
  keywords: ['亮度', '辐亮度', '输出功率', '束腰直径', '发散角', '半角', '全角', '立体角', 'W/(m^2·sr)'],
  notes: '小发散角下，束腰面积 A = π(d₀/2)² = πd₀²/4，远场立体角 Ω ≈ πθ²（θ 为半角）；若题干给出全角 Θ = 2θ，则 Ω ≈ πΘ²/4，故 B = 16P / (π²·d₀²·Θ²)。',
  source: '《激光器件及测试技术》光束特性与 2025-2026 期末计算题1',
  slots: [
    { slotId: 'slot-bri-b', localVarId: 'b', displaySymbol: 'B', kindId: 'brightness', definition: '激光亮度（辐亮度）', canonicalUnitId: 'W/(m^2·sr)', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-bri-p', localVarId: 'p', displaySymbol: 'P', kindId: 'power', definition: '激光输出功率', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-bri-d0', localVarId: 'd0', displaySymbol: 'd₀', kindId: 'diameter', definition: '束腰直径', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
    { slotId: 'slot-bri-theta', localVarId: 'theta', displaySymbol: 'θ', kindId: 'angle', definition: '半角发散角', objectRole: 'half_angle', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false, nonzero: true } },
    { slotId: 'slot-bri-theta-full', localVarId: 'theta_full', displaySymbol: 'Θ', kindId: 'angle', definition: '全角发散角', objectRole: 'full_angle', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-bri-half',
      title: '已知功率 P、束腰直径 d₀ 与半角发散角 θ 求亮度 B',
      targetSlotId: 'slot-bri-b',
      inputSlotIds: ['slot-bri-p', 'slot-bri-d0', 'slot-bri-theta'],
      constantIds: ['const-pi'],
      rhs: '4 * p / (pi^2 * d0^2 * theta^2)',
      guards: ['d0 > 0', 'theta > 0'],
      stepTemplates: [
        '束腰面积 A = πd₀²/4，远场立体角 Ω ≈ πθ²（θ 为半角），选用 B = 4P / (π²·d₀²·θ²)',
      ],
      reviewed: true,
    },
    {
      solveFormId: 'sf-bri-full',
      title: '已知功率 P、束腰直径 d₀ 与全角发散角 Θ 求亮度 B',
      targetSlotId: 'slot-bri-b',
      inputSlotIds: ['slot-bri-p', 'slot-bri-d0', 'slot-bri-theta-full'],
      constantIds: ['const-pi'],
      rhs: '16 * p / (pi^2 * d0^2 * theta_full^2)',
      guards: ['d0 > 0', 'theta_full > 0'],
      stepTemplates: [
        '因已知全角发散角 Θ（半角 θ = Θ/2），远场立体角 Ω ≈ π(Θ/2)² = πΘ²/4，束腰面积 A = πd₀²/4，故选用全角公式 B = 16P / (π²·d₀²·Θ²)',
      ],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-bri-exam',
      solveFormId: 'sf-bri-half',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '输出功率 P=50 mW，束腰直径 d₀=1 mm，半角发散角 θ=1.5 mrad，计算亮度 B。',
      knownInputs: {
        'slot-bri-p': { value: 50, unitId: 'mW' },
        'slot-bri-d0': { value: 1, unitId: 'mm' },
        'slot-bri-theta': { value: 1.5, unitId: 'mrad' },
      },
      targetKindId: 'brightness',
      expectedValue: (4 * 0.05) / (Math.PI * Math.PI * 1e-6 * 2.25e-6),
      expectedUnitId: 'W/(m^2·sr)',
      tolerance: 1e6,
      expectedStatus: 'computable',
      notes: 'B ≈ 9.006 × 10^9 W/(m²·sr)',
    },
    {
      exampleId: 'ex-bri-full',
      solveFormId: 'sf-bri-full',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '输出功率 P=1.2 W，束腰直径 d₀=0.6 mm，全角发散角 Θ=2.4 mrad，计算亮度 B。',
      knownInputs: {
        'slot-bri-p': { value: 1.2, unitId: 'W' },
        'slot-bri-d0': { value: 0.6, unitId: 'mm' },
        'slot-bri-theta-full': { value: 2.4, unitId: 'mrad' },
      },
      targetKindId: 'brightness',
      expectedValue: (16 * 1.2) / (Math.PI * Math.PI * 0.36e-6 * 5.76e-6),
      expectedUnitId: 'W/(m^2·sr)',
      tolerance: 1e7,
      expectedStatus: 'computable',
      notes: 'B ≈ 9.382 × 10^11 W/(m²·sr)',
    },
  ],
});

addEntry({
  id: 'formula-laser-irradiance',
  title: '圆形光束平均辐照度（功率密度）',
  subject: '激光器件及测试技术',
  displayTex: 'E = \\frac{P}{A} = \\frac{4 P}{\\pi d^2}',
  displayText: 'E = P / A = 4·P / (π·d²)',
  keywords: ['功率密度', '辐照度', '光束直径', '平均功率', '连续激光'],
  notes: '用于计算圆形光斑的功率密度，常作为激光安全评估与护目镜 OD 计算的前置量。',
  source: '《激光器件及测试技术》第10章',
  slots: [
    { slotId: 'slot-irr-e', localVarId: 'e', displaySymbol: 'E', kindId: 'irradiance', definition: '功率密度/辐照度', canonicalUnitId: 'W/m^2', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-irr-p', localVarId: 'p', displaySymbol: 'P', kindId: 'power', definition: '平均功率', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-irr-d', localVarId: 'd', displaySymbol: 'd', kindId: 'diameter', definition: '光束直径', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-irr-pd',
      title: '由功率 P 与光束直径 d 求功率密度 E',
      targetSlotId: 'slot-irr-e',
      inputSlotIds: ['slot-irr-p', 'slot-irr-d'],
      constantIds: ['const-pi'],
      rhs: '4 * p / (pi * d^2)',
      guards: ['d > 0'],
      stepTemplates: ['① 圆形光斑面积 A = πd²/4', '② 计算 E = 4P / (πd²) (W/m²)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-irr-355',
      solveFormId: 'sf-irr-pd',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '光束直径 3 mm，平均功率 3 W，求辐照度 E。',
      knownInputs: { 'slot-irr-p': { value: 3, unitId: 'W' }, 'slot-irr-d': { value: 3, unitId: 'mm' } },
      targetKindId: 'irradiance',
      expectedValue: (4 * 3) / (Math.PI * 9e-6),
      expectedUnitId: 'W/m^2',
      tolerance: 100,
      expectedStatus: 'computable',
      notes: 'E ≈ 4.244 × 10^5 W/m² ≈ 42.44 W/cm²',
    },
  ],
});

addEntry({
  id: 'formula-laser-od-goggles',
  title: '激光防护护目镜光密度 OD',
  subject: '激光器件及测试技术',
  displayTex: 'OD = \\log_{10}\\!\\left(\\frac{E}{\\text{MPE}}\\right) = \\log_{10}\\!\\left(\\frac{4P}{\\pi d^2 \\cdot \\text{MPE}}\\right)',
  displayText: 'OD = log₁₀(E / MPE) = log₁₀(4P / (π·d²·MPE))',
  keywords: ['OD', '光密度', '护目镜', 'MPE', '最大允许照射量', '355nm', '紫外', '连续工作', '激光安全'],
  notes: '依据 GB 7247.1，UVA (315~400 nm) 连续激光长期照射眼 MPE = 1 mW/cm² = 10 W/m²（或短期 10s 内按 10⁴ J/m² 计算）。实际选配护目镜 OD 值须向上取整（如算出 4.63 选 OD ≥ 5）。',
  source: '《激光器件及测试技术》第10章 / GB 7247.1 / 2025-2026 期末简答3',
  slots: [
    { slotId: 'slot-od-val', localVarId: 'od', displaySymbol: 'OD', kindId: 'dimensionless', definition: '所需最小光密度 OD', canonicalUnitId: '1', domain: { min: 0, minInclusive: true } },
    { slotId: 'slot-od-p', localVarId: 'p', displaySymbol: 'P', kindId: 'power', definition: '激光平均功率', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-od-d', localVarId: 'd', displaySymbol: 'd', kindId: 'diameter', definition: '光束直径（若小于 7 mm 可按实际束径评估直视风险）', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
    { slotId: 'slot-od-mpe', localVarId: 'mpe', displaySymbol: 'MPE', kindId: 'irradiance', definition: '最大允许照射量', canonicalUnitId: 'W/m^2', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-od-from-pd',
      title: '已知功率 P、直径 d 与 MPE 求所需 OD',
      targetSlotId: 'slot-od-val',
      inputSlotIds: ['slot-od-p', 'slot-od-d', 'slot-od-mpe'],
      constantIds: ['const-pi'],
      rhs: 'log10(4 * p / (pi * d^2 * mpe))',
      guards: ['p > 0', 'd > 0', 'mpe > 0'],
      stepTemplates: [
        '① 计算光束辐照度 E = 4P / (πd²)。',
        '② 代入对应波段最大允许照射量 MPE（355 nm UVA 连续长期照射 MPE = 10 W/m² = 1 mW/cm²）。',
        '③ 计算 OD = log₁₀(E / MPE)，工程上向上取整选择护目镜标称 OD 等级。',
      ],
      reviewed: true,
    },
    {
      solveFormId: 'sf-od-uva-const',
      title: '315~400nm 紫外连续激光快速估算（内置 MPE_UVA = 10 W/m²）',
      targetSlotId: 'slot-od-val',
      inputSlotIds: ['slot-od-p', 'slot-od-d'],
      constantIds: ['const-pi', 'const-mpe-uva-cw'],
      rhs: 'log10(4 * p / (pi * d^2 * MPE_UVA))',
      guards: ['p > 0', 'd > 0'],
      stepTemplates: [
        '① 选用 UVA (315~400 nm) 连续长期 MPE_UVA = 10 W/m² (1 mW/cm²)。',
        '② 计算 E = 4P / (πd²)，再求 OD = log₁₀(E / MPE_UVA)。',
        '③ 将计算得到的 OD 向上取整（如 4.63 → 选用 OD ≥ 5 的护目镜）。',
      ],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-od-355nm',
      solveFormId: 'sf-od-uva-const',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '355 nm 连续激光器，光束直径 3 mm，平均功率 3 W，求所需护目镜最小 OD 值。',
      knownInputs: { 'slot-od-p': { value: 3, unitId: 'W' }, 'slot-od-d': { value: 3, unitId: 'mm' } },
      targetKindId: 'dimensionless',
      expectedValue: Math.log10((4 * 3) / (Math.PI * 9e-6 * 10)),
      expectedUnitId: '1',
      tolerance: 0.01,
      expectedStatus: 'computable',
      notes: 'OD ≈ 4.628，应选择 OD ≥ 5 的紫外激光护目镜。',
    },
  ],
});

addEntry({
  id: 'formula-laser-lidt-linear',
  title: '1-on-1 激光损伤阈值线性外推公式',
  subject: '激光器件及测试技术',
  displayTex: 'p = a + b H,\\quad H_{\\text{th}} = -\\frac{a}{b}',
  displayText: 'p = a + b·H，零几率损伤阈值 H_th = -a / b',
  keywords: ['1-on-1', '损伤阈值', '最小二乘', '线性拟合', '零概率', '零几率', 'GB/T 16601', 'LIDT'],
  notes: '最小二乘拟合直线 p = a + bH，令损伤概率 p = 0 外推即得零损伤概率阈值 H_th = -a/b。多组 (H_i, p_i) 表格数据请使用工作台内置“1-on-1 线性最小二乘拟合器”。',
  source: '《激光器件及测试技术》4.5.1 / GB/T 16601.2-2017',
  slots: [
    { slotId: 'slot-lidt-hth', localVarId: 'hth', displaySymbol: 'H_th', kindId: 'fluence', definition: '零损伤概率激光损伤阈值', canonicalUnitId: 'J/m^2', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-lidt-a', localVarId: 'a', displaySymbol: 'a', kindId: 'dimensionless', definition: '线性拟合截距 a（须为负值）', canonicalUnitId: '1', domain: {} },
    { slotId: 'slot-lidt-b', localVarId: 'b', displaySymbol: 'b', kindId: 'dimensionless', definition: '线性拟合斜率 b（每单位 J/m² 或 J/cm² 概率增量）', canonicalUnitId: '1', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-lidt-ab',
      title: '已知回归截距 a 与斜率 b，外推 H_th = -a / b',
      targetSlotId: 'slot-lidt-hth',
      inputSlotIds: ['slot-lidt-a', 'slot-lidt-b'],
      constantIds: [],
      rhs: '-a / b',
      guards: ['b > 0'],
      stepTemplates: ['① 线性回归模型 p = a + b·H', '② 令 p = 0 得 H_th = -a / b'],
      reviewed: true,
    },
  ],
  examples: [],
});

addEntry({
  id: 'formula-laser-s-on-1-points',
  title: 'S-on-1 最小测试点数估算',
  subject: '激光器件及测试技术',
  displayTex: 'N_{\\text{ms}} = 5 \\times \\text{Int}(1 + \\lg S)',
  displayText: 'N_ms ≈ 5 · (1 + log₁₀(S))',
  keywords: ['S-on-1', 'S对1', '最小点数', '脉冲数', '损伤阈值'],
  notes: '按 GB/T 16601.2，S 对 1 测试中每个典型脉冲能量下最少测试点数估算公式（严格取整 Int(1+lg S) 后乘 5）。',
  source: '《激光器件及测试技术》4.5.2',
  slots: [
    { slotId: 'slot-s1-n', localVarId: 'nms', displaySymbol: 'N_ms', kindId: 'dimensionless', definition: '最小测试点数', canonicalUnitId: '1', domain: { min: 5, minInclusive: true } },
    { slotId: 'slot-s1-s', localVarId: 's', displaySymbol: 'S', kindId: 'dimensionless', definition: '每个测试点脉冲数 S', canonicalUnitId: '1', domain: { min: 1, minInclusive: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-s1-nms',
      title: '估算 S-on-1 最小测试点数',
      targetSlotId: 'slot-s1-n',
      inputSlotIds: ['slot-s1-s'],
      constantIds: [],
      rhs: '5 * (1 + log10(s))',
      guards: ['s >= 1'],
      stepTemplates: ['① 计算 1 + log₁₀(S)', '② 取整后乘以 5'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-s1-100',
      solveFormId: 'sf-s1-nms',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: 'S-on-1 测试脉冲数 S = 100，估算最小测试点数。',
      knownInputs: { 'slot-s1-s': { value: 100, unitId: '1' } },
      targetKindId: 'dimensionless',
      expectedValue: 15,
      expectedUnitId: '1',
      tolerance: 0.01,
      expectedStatus: 'computable',
      notes: '5*(1+2)=15',
    },
  ],
});

addEntry({
  id: 'formula-laser-bpp',
  title: '光束参数乘积 BPP',
  subject: '激光器件及测试技术',
  displayTex: '\\text{BPP} = \\omega_0 \\cdot \\theta',
  displayText: 'BPP = ω₀ · θ',
  keywords: ['BPP', '光束参数乘积', '束腰半宽', '半角发散角', '传输不变量'],
  notes: '基模高斯光束 BPP = λ/π ≈ 0.318λ；实际光束 BPP = M²·λ/π。',
  source: '《激光器件及测试技术》9.3',
  slots: [
    { slotId: 'slot-bpp-v', localVarId: 'bpp', displaySymbol: 'BPP', kindId: 'bpp', definition: '光束参数乘积', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-bpp-w0', localVarId: 'w0', displaySymbol: 'ω₀', kindId: 'radius', definition: '束腰半宽度', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-bpp-th', localVarId: 'theta', displaySymbol: 'θ', kindId: 'angle', definition: '远场半角发散角', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-bpp',
      title: '计算光束参数乘积 BPP = ω₀ · θ',
      targetSlotId: 'slot-bpp-v',
      inputSlotIds: ['slot-bpp-w0', 'slot-bpp-th'],
      constantIds: [],
      rhs: 'w0 * theta',
      guards: ['w0 > 0', 'theta > 0'],
      stepTemplates: ['① 统一 ω₀ (m) 与 θ (rad)', '② 相乘得 BPP (m·rad)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-bpp-1',
      solveFormId: 'sf-bpp',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '束腰半宽 0.5 mm，半角发散角 1.5 mrad，求 BPP。',
      knownInputs: { 'slot-bpp-w0': { value: 0.5, unitId: 'mm' }, 'slot-bpp-th': { value: 1.5, unitId: 'mrad' } },
      targetKindId: 'bpp',
      expectedValue: 0.5e-3 * 1.5e-3,
      expectedUnitId: 'm',
      tolerance: 1e-9,
      expectedStatus: 'computable',
      notes: '0.75 mm·mrad',
    },
  ],
});

addEntry({
  id: 'formula-laser-beta-factor',
  title: '衍射极限倍率因子 β',
  subject: '激光器件及测试技术',
  displayTex: '\\beta = \\frac{\\theta_{\\text{real}}}{\\theta_{\\text{ideal}}}',
  displayText: 'β = θ_real / θ_ideal',
  keywords: ['β因子', '衍射极限倍率', '远场光束质量', '讲义9.2'],
  notes: '实际发散角与理想衍射极限发散角之比，β ≥ 1，越接近 1 越好。',
  source: '《激光器件及测试技术》9.2',
  slots: [
    { slotId: 'slot-beta-v', localVarId: 'beta', displaySymbol: 'β', kindId: 'dimensionless', definition: '衍射极限倍率因子', canonicalUnitId: '1', domain: { min: 1, minInclusive: true } },
    { slotId: 'slot-beta-r', localVarId: 'tr', displaySymbol: 'θ_real', kindId: 'angle', definition: '实际远场发散角', objectRole: 'real', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-beta-i', localVarId: 'ti', displaySymbol: 'θ_ideal', kindId: 'angle', definition: '理想衍射极限发散角', objectRole: 'ideal', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-beta',
      title: '计算 β = θ_real / θ_ideal',
      targetSlotId: 'slot-beta-v',
      inputSlotIds: ['slot-beta-r', 'slot-beta-i'],
      constantIds: [],
      rhs: 'tr / ti',
      guards: ['ti > 0'],
      stepTemplates: ['① 统一角度单位', '② 计算实际角与理想角之比'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-beta-1',
      solveFormId: 'sf-beta',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '实际发散角 2.4 mrad，理想发散角 0.8 mrad，求 β 因子。',
      knownInputs: { 'slot-beta-r': { value: 2.4, unitId: 'mrad' }, 'slot-beta-i': { value: 0.8, unitId: 'mrad' } },
      targetKindId: 'dimensionless',
      expectedValue: 3,
      expectedUnitId: '1',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: 'β = 3',
    },
  ],
});

addEntry({
  id: 'formula-laser-bq',
  title: '桶中功率比 BQ',
  subject: '激光器件及测试技术',
  displayTex: 'BQ = \\sqrt{\\frac{P_{\\text{ideal}}}{P_{\\text{real}}}}',
  displayText: 'BQ = √(P_ideal / P_real)',
  keywords: ['BQ', '桶中功率比', 'PIB', '远场光束质量'],
  notes: '相同桶尺寸内理想光斑功率与实际光斑功率比值的平方根。',
  source: '《激光器件及测试技术》9.2',
  slots: [
    { slotId: 'slot-bq-v', localVarId: 'bq', displaySymbol: 'BQ', kindId: 'dimensionless', definition: '桶中功率比', canonicalUnitId: '1', domain: { min: 1, minInclusive: true } },
    { slotId: 'slot-bq-id', localVarId: 'pid', displaySymbol: 'P_ideal', kindId: 'power', definition: '理想环围功率', objectRole: 'ideal', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-bq-re', localVarId: 'pre', displaySymbol: 'P_real', kindId: 'power', definition: '实际环围功率', objectRole: 'real', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-bq',
      title: '计算 BQ = sqrt(P_ideal / P_real)',
      targetSlotId: 'slot-bq-v',
      inputSlotIds: ['slot-bq-id', 'slot-bq-re'],
      constantIds: [],
      rhs: 'sqrt(pid / pre)',
      guards: ['pre > 0'],
      stepTemplates: ['① 统一功率单位', '② 求功率比并开平方'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-bq-1',
      solveFormId: 'sf-bq',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '理想桶中功率 80 W，实际桶中功率 20 W，求 BQ。',
      knownInputs: { 'slot-bq-id': { value: 80, unitId: 'W' }, 'slot-bq-re': { value: 20, unitId: 'W' } },
      targetKindId: 'dimensionless',
      expectedValue: 2,
      expectedUnitId: '1',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: 'BQ = 2',
    },
  ],
});

addEntry({
  id: 'formula-laser-far-field-div',
  title: '焦面光斑法测远场发散角',
  subject: '激光器件及测试技术',
  displayTex: '\\theta = \\frac{\\omega_f}{f}',
  displayText: 'θ = ω_f / f',
  keywords: ['远场发散角', '焦面光斑', '透镜焦距'],
  notes: '用焦距 f 的透镜将光束聚焦，测焦面光斑半径 ω_f，小角下 θ ≈ ω_f / f。',
  source: '《激光器件及测试技术》9.2',
  slots: [
    { slotId: 'slot-ffd-th', localVarId: 'theta', displaySymbol: 'θ', kindId: 'angle', definition: '远场半角发散角', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-ffd-wf', localVarId: 'wf', displaySymbol: 'ω_f', kindId: 'radius', definition: '焦面光斑半径', objectRole: 'focal', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-ffd-f', localVarId: 'f', displaySymbol: 'f', kindId: 'focal_length', definition: '聚焦透镜焦距', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-ffd',
      title: '计算发散角 θ = ω_f / f',
      targetSlotId: 'slot-ffd-th',
      inputSlotIds: ['slot-ffd-wf', 'slot-ffd-f'],
      constantIds: [],
      rhs: 'wf / f',
      guards: ['f > 0'],
      stepTemplates: ['① 统一换算为 m', '② 计算 ω_f / f (rad)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-ffd-1',
      solveFormId: 'sf-ffd',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '焦面光斑半径 0.2 mm，透镜焦距 200 mm，求发散角。',
      knownInputs: { 'slot-ffd-wf': { value: 0.2, unitId: 'mm' }, 'slot-ffd-f': { value: 200, unitId: 'mm' } },
      targetKindId: 'angle',
      expectedValue: 1e-3,
      expectedUnitId: 'rad',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '1 mrad',
    },
  ],
});

addEntry({
  id: 'formula-laser-fp-finesse',
  title: 'F-P 谐振腔精细度与高反镜反射率',
  subject: '激光器件及测试技术',
  displayTex: 'F = \\frac{\\text{FSR}}{\\text{FWHM}},\\quad R_1 R_2 = \\left(\\frac{\\sqrt{4F^2+\\pi^2}-\\pi}{2F}\\right)^2',
  displayText: 'F = FSR / FWHM；R₁R₂ = ((√(4F² + π²) - π) / (2F))²',
  keywords: ['F-P腔', '精细度', 'FSR', 'FWHM', '自由光谱区', '高反率', '讲义2.4.5'],
  notes: '通过测量透射谱自由光谱区 FSR 与半峰全宽 FWHM 求精细度 F，进而反算腔镜反射率乘积。',
  source: '《激光器件及测试技术》2.4.5',
  slots: [
    { slotId: 'slot-fp-f', localVarId: 'fin', displaySymbol: 'F', kindId: 'dimensionless', definition: '谐振腔精细度', canonicalUnitId: '1', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-fp-r', localVarId: 'refl', displaySymbol: 'R', kindId: 'dimensionless', definition: '等反射率单片高反镜反射率', canonicalUnitId: '1', domain: { min: 0, max: 1, minInclusive: true, maxInclusive: true } },
    { slotId: 'slot-fp-fsr', localVarId: 'fsr', displaySymbol: 'FSR', kindId: 'frequency', definition: '自由光谱区', objectRole: 'fsr', canonicalUnitId: 'Hz', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-fp-fwhm', localVarId: 'fwhm', displaySymbol: 'FWHM', kindId: 'frequency', definition: '半峰全宽', objectRole: 'fwhm', canonicalUnitId: 'Hz', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-fp-f',
      title: '由 FSR 与 FWHM 计算精细度 F = FSR / FWHM',
      targetSlotId: 'slot-fp-f',
      inputSlotIds: ['slot-fp-fsr', 'slot-fp-fwhm'],
      constantIds: [],
      rhs: 'fsr / fwhm',
      guards: ['fwhm > 0'],
      stepTemplates: ['根据 F-P 腔透射谱，精细度等于自由光谱区与半峰全宽之比 F = FSR / FWHM'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-fp-r',
      title: '由 FSR 与 FWHM 直接反推单片镜反射率 R（R₁=R₂=R）',
      targetSlotId: 'slot-fp-r',
      inputSlotIds: ['slot-fp-fsr', 'slot-fp-fwhm'],
      constantIds: ['const-pi'],
      rhs: '(sqrt(4 * (fsr / fwhm)^2 + pi^2) - pi) / (2 * (fsr / fwhm))',
      guards: ['fwhm > 0'],
      stepTemplates: ['由精细度 F = FSR / FWHM 与 R₁R₂ = ((√(4F² + π²) - π)/(2F))²，当两腔镜相同 (R₁=R₂=R) 时得 R = (√(4F² + π²) - π)/(2F)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-fp-1',
      solveFormId: 'sf-fp-f',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: 'F-P 腔 FSR = 1.5 GHz，FWHM = 15 MHz，求精细度 F。',
      knownInputs: { 'slot-fp-fsr': { value: 1.5, unitId: 'GHz' }, 'slot-fp-fwhm': { value: 15, unitId: 'MHz' } },
      targetKindId: 'dimensionless',
      expectedValue: 100,
      expectedUnitId: '1',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: 'F = 100',
    },
  ],
});

addEntry({
  id: 'formula-laser-cavity-loss',
  title: '谐振腔损耗比较法反射率',
  subject: '激光器件及测试技术',
  displayTex: 'R = (1 - L)^4',
  displayText: 'R = (1 - L)⁴',
  keywords: ['谐振腔损耗', '反射率', '菲涅尔损耗', '旋转窗台', '讲义2.4.6'],
  notes: '旋转窗台有四个界面，单界面损耗为 L 时，换算后待测高反镜反射率为 R = (1-L)^4。',
  source: '《激光器件及测试技术》2.4.6',
  slots: [
    { slotId: 'slot-cl-r', localVarId: 'r', displaySymbol: 'R', kindId: 'dimensionless', definition: '待测反射率', canonicalUnitId: '1', domain: { min: 0, max: 1, minInclusive: true, maxInclusive: true } },
    { slotId: 'slot-cl-l', localVarId: 'loss', displaySymbol: 'L', kindId: 'dimensionless', definition: '单界面菲涅尔损耗', canonicalUnitId: '1', domain: { min: 0, max: 1, minInclusive: true, maxInclusive: false } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-cl-r',
      title: '计算 R = (1 - L)^4',
      targetSlotId: 'slot-cl-r',
      inputSlotIds: ['slot-cl-l'],
      constantIds: [],
      rhs: '(1 - loss)^4',
      guards: ['0 <= loss < 1'],
      stepTemplates: ['① 代入单界面损耗 L', '② 计算 (1-L)^4'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-cl-1',
      solveFormId: 'sf-cl-r',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '单界面损耗 L = 0.001，求反射率 R。',
      knownInputs: { 'slot-cl-l': { value: 0.001, unitId: '1' } },
      targetKindId: 'dimensionless',
      expectedValue: Math.pow(0.999, 4),
      expectedUnitId: '1',
      tolerance: 1e-9,
      expectedStatus: 'computable',
      notes: '0.996006',
    },
  ],
});

addEntry({
  id: 'formula-laser-pulse-power',
  title: '脉冲激光平均功率与峰值功率',
  subject: '激光器件及测试技术',
  displayTex: 'P_{\\text{avg}} = E_p f_{\\text{rep}},\\quad P_{\\text{peak}} = \\frac{E_p}{\\tau}',
  displayText: 'P_avg = E_p · f_rep；P_peak = E_p / τ',
  keywords: ['脉冲激光', '平均功率', '峰值功率', '单脉冲能量', '重复频率', '脉宽'],
  notes: '注意区分平均功率与峰值功率；纳秒/皮秒脉宽须先换算为秒 (s)。',
  source: '《激光器件及测试技术》第7、8章',
  slots: [
    { slotId: 'slot-pp-pavg', localVarId: 'pavg', displaySymbol: 'P_avg', kindId: 'power', definition: '平均功率', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-pp-ep', localVarId: 'ep', displaySymbol: 'E_p', kindId: 'energy', definition: '单脉冲能量', canonicalUnitId: 'J', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-pp-frep', localVarId: 'frep', displaySymbol: 'f_rep', kindId: 'frequency', definition: '脉冲重复频率', canonicalUnitId: 'Hz', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-pp-tau', localVarId: 'tau', displaySymbol: 'τ', kindId: 'time', definition: '脉冲宽度', canonicalUnitId: 's', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-pp-avg',
      title: '求平均功率 P_avg = E_p · f_rep',
      targetSlotId: 'slot-pp-pavg',
      inputSlotIds: ['slot-pp-ep', 'slot-pp-frep'],
      constantIds: [],
      rhs: 'ep * frep',
      guards: ['ep > 0', 'frep > 0'],
      stepTemplates: ['① 换算 E_p (J) 与 f_rep (Hz)', '② 相乘得平均功率 P_avg (W)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-pp-peak',
      title: '求峰值功率 P_peak = E_p / τ',
      targetSlotId: 'slot-pp-pavg',
      inputSlotIds: ['slot-pp-ep', 'slot-pp-tau'],
      constantIds: [],
      rhs: 'ep / tau',
      guards: ['ep > 0', 'tau > 0'],
      stepTemplates: ['① 换算 E_p (J) 与脉宽 τ (s)', '② 计算 E_p / τ 得峰值功率 (W)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-pp-1',
      solveFormId: 'sf-pp-peak',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '单脉冲能量 10 mJ，脉冲宽度 10 ns，求峰值功率。',
      knownInputs: { 'slot-pp-ep': { value: 10, unitId: 'mJ' }, 'slot-pp-tau': { value: 10, unitId: 'ns' } },
      targetKindId: 'power',
      expectedValue: 1e6,
      expectedUnitId: 'W',
      tolerance: 1,
      expectedStatus: 'computable',
      notes: '1 MW',
    },
  ],
});

addEntry({
  id: 'formula-laser-fluence',
  title: '单脉冲激光能量密度（通量）',
  subject: '激光器件及测试技术',
  displayTex: 'H = \\frac{4 E_p}{\\pi d^2}',
  displayText: 'H = 4·E_p / (π·d²)',
  keywords: ['能量密度', '激光通量', '单脉冲能量', '损伤测试', 'J/cm^2'],
  notes: '常用于将测得的单脉冲能量 E_p 与有效光斑直径 d 换算为能量密度 H。',
  source: '《激光器件及测试技术》第4章',
  slots: [
    { slotId: 'slot-fl-h', localVarId: 'h_flu', displaySymbol: 'H', kindId: 'fluence', definition: '激光能量密度', canonicalUnitId: 'J/m^2', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-fl-e', localVarId: 'ep', displaySymbol: 'E_p', kindId: 'energy', definition: '单脉冲能量', canonicalUnitId: 'J', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-fl-d', localVarId: 'd', displaySymbol: 'd', kindId: 'diameter', definition: '光斑直径', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-fl-ed',
      title: '由脉冲能量与光斑直径求能量密度 H',
      targetSlotId: 'slot-fl-h',
      inputSlotIds: ['slot-fl-e', 'slot-fl-d'],
      constantIds: ['const-pi'],
      rhs: '4 * ep / (pi * d^2)',
      guards: ['d > 0'],
      stepTemplates: ['① 光斑面积 A = πd²/4', '② 计算 H = 4E_p / (πd²) (J/m²)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-fl-1',
      solveFormId: 'sf-fl-ed',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '单脉冲能量 100 mJ，光斑直径 1 mm，求能量密度。',
      knownInputs: { 'slot-fl-e': { value: 100, unitId: 'mJ' }, 'slot-fl-d': { value: 1, unitId: 'mm' } },
      targetKindId: 'fluence',
      expectedValue: (4 * 0.1) / (Math.PI * 1e-6),
      expectedUnitId: 'J/m^2',
      tolerance: 100,
      expectedStatus: 'computable',
      notes: '约 1.273×10^5 J/m² = 12.73 J/cm²',
    },
  ],
});

addEntry({
  id: 'formula-laser-rayleigh',
  title: '高斯光束瑞利长度',
  subject: '激光器件及测试技术',
  displayTex: 'z_R = \\frac{\\pi \\omega_0^2}{\\lambda}',
  displayText: 'z_R = π·ω₀² / λ',
  keywords: ['瑞利长度', '高斯光束', '束腰半径', 'M2测量', 'ISO 11146'],
  notes: 'ISO 11146 标准测 M² 时至少测 10 个位置，其中至少 5 次位于瑞利长度之内。',
  source: '《激光器件及测试技术》9.3',
  slots: [
    { slotId: 'slot-zr-z', localVarId: 'zr', displaySymbol: 'z_R', kindId: 'distance', definition: '瑞利长度', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-zr-w0', localVarId: 'w0', displaySymbol: 'ω₀', kindId: 'radius', definition: '束腰半径', objectRole: 'waist', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-zr-lam', localVarId: 'w', displaySymbol: 'λ', kindId: 'wavelength', definition: '激光波长', canonicalUnitId: 'm', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-zr',
      title: '计算瑞利长度 z_R = π·ω₀² / λ',
      targetSlotId: 'slot-zr-z',
      inputSlotIds: ['slot-zr-w0', 'slot-zr-lam'],
      constantIds: ['const-pi'],
      rhs: 'pi * w0^2 / w',
      guards: ['w > 0'],
      stepTemplates: ['① 统一 ω₀ 与 λ 到 m', '② 计算 π·ω₀² / λ'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-zr-1',
      solveFormId: 'sf-zr',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '波长 1064 nm，束腰半径 0.5 mm，求瑞利长度。',
      knownInputs: { 'slot-zr-w0': { value: 0.5, unitId: 'mm' }, 'slot-zr-lam': { value: 1064, unitId: 'nm' } },
      targetKindId: 'distance',
      expectedValue: (Math.PI * 0.25e-6) / 1064e-9,
      expectedUnitId: 'm',
      tolerance: 1e-3,
      expectedStatus: 'computable',
      notes: '约 0.738 m',
    },
  ],
});

addEntry({
  id: 'formula-laser-per',
  title: '偏振消光比 PER (dB)',
  subject: '激光器件及测试技术',
  displayTex: '\\text{PER} = 10\\log_{10}\\!\\left(\\frac{P_{\\max}}{P_{\\min}}\\right)',
  displayText: 'PER = 10·log₁₀(P_max / P_min)',
  keywords: ['偏振消光比', 'PER', '偏振测量', 'dB'],
  notes: '通过检偏器测得最大透射功率 P_max 与正交最小透射功率 P_min 评估线偏振度。',
  source: '《激光器件及测试技术》第3章',
  slots: [
    { slotId: 'slot-per-val', localVarId: 'per', displaySymbol: 'PER', kindId: 'dimensionless', definition: '偏振消光比 (dB)', canonicalUnitId: '1', domain: {} },
    { slotId: 'slot-per-max', localVarId: 'pmax', displaySymbol: 'P_max', kindId: 'power', definition: '最大偏振透射功率', objectRole: 'max', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-per-min', localVarId: 'pmin', displaySymbol: 'P_min', kindId: 'power', definition: '最小正交透射功率', objectRole: 'min', canonicalUnitId: 'W', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-per',
      title: '计算 PER = 10·log10(P_max / P_min)',
      targetSlotId: 'slot-per-val',
      inputSlotIds: ['slot-per-max', 'slot-per-min'],
      constantIds: [],
      rhs: '10 * log10(pmax / pmin)',
      guards: ['pmax > 0', 'pmin > 0'],
      stepTemplates: ['① 统一功率单位', '② 计算 10·log₁₀(P_max / P_min) dB'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-per-1',
      solveFormId: 'sf-per',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '最大透射功率 100 mW，最小透射功率 0.1 mW，求偏振消光比 PER。',
      knownInputs: { 'slot-per-max': { value: 100, unitId: 'mW' }, 'slot-per-min': { value: 0.1, unitId: 'mW' } },
      targetKindId: 'dimensionless',
      expectedValue: 30,
      expectedUnitId: '1',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '30 dB',
    },
  ],
});

// ==================== 3. 基础力学、几何光学、直流电路（补齐三科及专项回归） ====================

addEntry({
  id: 'formula-optics-thin-lens',
  title: '薄透镜高斯成像公式（求焦距）',
  subject: '基础光学',
  displayTex: "\\frac{1}{f'} = \\frac{1}{u} + \\frac{1}{v}\\Rightarrow f' = \\frac{u v}{u + v}",
  displayText: "1/f' = 1/u + 1/v  ⇒  f' = u·v / (u + v)",
  keywords: ['焦距', '薄透镜', '物距', '像距', '成像公式'],
  notes: '按实像符号规则（物距 u > 0，实像像距 v > 0）。',
  source: '基础几何光学',
  slots: [
    { slotId: 'slot-tl-f', localVarId: 'fp', displaySymbol: "f'", kindId: 'focal_length', definition: '透镜焦距', canonicalUnitId: 'm', domain: {} },
    { slotId: 'slot-tl-u', localVarId: 'u', displaySymbol: 'u', kindId: 'distance', definition: '物距', objectRole: 'object', canonicalUnitId: 'm', domain: { nonzero: true } },
    { slotId: 'slot-tl-v', localVarId: 'v', displaySymbol: 'v', kindId: 'distance', definition: '像距', objectRole: 'image', canonicalUnitId: 'm', domain: { nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-tl-f',
      title: '由物距 u 与像距 v 求焦距',
      targetSlotId: 'slot-tl-f',
      inputSlotIds: ['slot-tl-u', 'slot-tl-v'],
      constantIds: [],
      rhs: 'u * v / (u + v)',
      guards: ['u + v != 0'],
      stepTemplates: ["① 选用 f' = u·v / (u + v)", '② 统一换算为 m 后代入'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-tl-1',
      solveFormId: 'sf-tl-f',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '物距 u = 30 cm，像距 v = 60 cm，求薄透镜焦距。',
      knownInputs: { 'slot-tl-u': { value: 30, unitId: 'cm' }, 'slot-tl-v': { value: 60, unitId: 'cm' } },
      targetKindId: 'focal_length',
      expectedValue: 0.2,
      expectedUnitId: 'm',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '0.2 m (20 cm)',
    },
  ],
});

addEntry({
  id: 'formula-optics-snell',
  title: '斯涅尔折射定律（求折射角正弦）',
  subject: '基础光学',
  displayTex: 'n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2',
  displayText: 'sin(θ₂) = (n₁ / n₂) · sin(θ₁)',
  keywords: ['折射定律', '斯涅尔', 'sin', '入射角', '折射率'],
  notes: '三角函数参数必须为角度量（° 或 rad），禁止传入普通无量纲数。',
  source: '基础几何光学',
  slots: [
    { slotId: 'slot-sn-s2', localVarId: 'sin2', displaySymbol: 'sinθ₂', kindId: 'dimensionless', definition: '折射角正弦值', canonicalUnitId: '1', domain: { min: -1, max: 1, minInclusive: true, maxInclusive: true } },
    { slotId: 'slot-sn-n1', localVarId: 'n1', displaySymbol: 'n₁', kindId: 'refractive_index', definition: '入射介质折射率', objectRole: '1', canonicalUnitId: '1', domain: { min: 1, minInclusive: true } },
    { slotId: 'slot-sn-t1', localVarId: 't1', displaySymbol: 'θ₁', kindId: 'angle', definition: '入射角', canonicalUnitId: 'rad', domain: { min: 0, minInclusive: true } },
    { slotId: 'slot-sn-n2', localVarId: 'n2', displaySymbol: 'n₂', kindId: 'refractive_index', definition: '折射介质折射率', objectRole: '2', canonicalUnitId: '1', domain: { min: 1, minInclusive: true, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-sn-sin2',
      title: '计算 sin(θ₂) = (n₁ / n₂) · sin(θ₁)',
      targetSlotId: 'slot-sn-s2',
      inputSlotIds: ['slot-sn-n1', 'slot-sn-t1', 'slot-sn-n2'],
      constantIds: [],
      rhs: '(n1 / n2) * sin(t1)',
      guards: ['n2 > 0'],
      stepTemplates: ['① 角度换算为弧度 rad', '② 计算 (n₁/n₂)·sin(θ₁)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-sn-30',
      solveFormId: 'sf-sn-sin2',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '光从空气(n₁=1)以 30° 入射角进入介质(n₂=1)，求 sinθ₂。',
      knownInputs: { 'slot-sn-n1': { value: 1, unitId: '1' }, 'slot-sn-t1': { value: 30, unitId: 'deg' }, 'slot-sn-n2': { value: 1, unitId: '1' } },
      targetKindId: 'dimensionless',
      expectedValue: 0.5,
      expectedUnitId: '1',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: 'sin(30°) = 0.5',
    },
  ],
});

addEntry({
  id: 'formula-mech-newton2',
  title: '牛顿第二定律',
  subject: '基础力学',
  displayTex: 'F = m a',
  displayText: 'F = m · a',
  keywords: ['力', '牛顿第二定律', '质量', '加速度', 'F', 'm', 'a'],
  notes: '合外力 F 与加速度 a 同向，单位为牛顿 (N = kg·m/s²)。',
  source: '基础力学',
  slots: [
    { slotId: 'slot-n2-f', localVarId: 'f_force', displaySymbol: 'F', kindId: 'force', definition: '合外力', canonicalUnitId: 'N', domain: {} },
    { slotId: 'slot-n2-m', localVarId: 'm', displaySymbol: 'm', kindId: 'mass', definition: '物体质量', canonicalUnitId: 'kg', domain: { min: 0, minInclusive: false, nonzero: true } },
    { slotId: 'slot-n2-a', localVarId: 'a', displaySymbol: 'a', kindId: 'acceleration', definition: '加速度', canonicalUnitId: 'm/s^2', domain: {} },
  ],
  solveForms: [
    {
      solveFormId: 'sf-n2-f',
      title: '由质量 m 与加速度 a 求力 F = m·a',
      targetSlotId: 'slot-n2-f',
      inputSlotIds: ['slot-n2-m', 'slot-n2-a'],
      constantIds: [],
      rhs: 'm * a',
      guards: ['m > 0'],
      stepTemplates: ['① 质量换算为 kg，加速度为 m/s²', '② 计算 F = m·a (N)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-n2-a',
      title: '反算加速度 a = F / m',
      targetSlotId: 'slot-n2-a',
      inputSlotIds: ['slot-n2-f', 'slot-n2-m'],
      constantIds: [],
      rhs: 'f_force / m',
      guards: ['m > 0'],
      stepTemplates: ['① 计算 a = F / m (m/s²)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-n2-1',
      solveFormId: 'sf-n2-f',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '质量 2 kg 的物体加速度为 3 m/s²，求所受力。',
      knownInputs: { 'slot-n2-m': { value: 2, unitId: 'kg' }, 'slot-n2-a': { value: 3, unitId: 'm/s^2' } },
      targetKindId: 'force',
      expectedValue: 6,
      expectedUnitId: 'N',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '6 N',
    },
  ],
});

addEntry({
  id: 'formula-mech-kinematics',
  title: '相对速度与匀速位移公式',
  subject: '基础力学',
  displayTex: 's = v t,\\quad v_{\\text{rel}} = v_{\\text{甲}} - v_{\\text{乙}}',
  displayText: 's = v · t；同向相对速度 v_rel = v_甲 - v_乙',
  keywords: ['速度', '位移', '时间', '相对速度', '甲', '乙', 'km/h'],
  notes: '同题出现甲、乙两物体速度时分别绑定到角色槽位 v_甲 与 v_乙，禁止混绑。',
  source: '基础力学',
  slots: [
    { slotId: 'slot-kin-s', localVarId: 's', displaySymbol: 's', kindId: 'distance', definition: '位移/路程', canonicalUnitId: 'm', domain: {} },
    { slotId: 'slot-kin-v', localVarId: 'v', displaySymbol: 'v', kindId: 'speed', definition: '单物体速度', canonicalUnitId: 'm/s', domain: {} },
    { slotId: 'slot-kin-t', localVarId: 't', displaySymbol: 't', kindId: 'time', definition: '运动时间', canonicalUnitId: 's', domain: { min: 0, minInclusive: false, nonzero: true } },
    { slotId: 'slot-kin-v1', localVarId: 'v1', displaySymbol: 'v_甲', kindId: 'speed', definition: '物体甲的速度', objectRole: '甲', canonicalUnitId: 'm/s', domain: {} },
    { slotId: 'slot-kin-v2', localVarId: 'v2', displaySymbol: 'v_乙', kindId: 'speed', definition: '物体乙的速度', objectRole: '乙', canonicalUnitId: 'm/s', domain: {} },
    { slotId: 'slot-kin-vrel', localVarId: 'vrel', displaySymbol: 'v_rel', kindId: 'speed', definition: '甲相对乙的速度', canonicalUnitId: 'm/s', domain: {} },
  ],
  solveForms: [
    {
      solveFormId: 'sf-kin-s',
      title: '求位移 s = v · t',
      targetSlotId: 'slot-kin-s',
      inputSlotIds: ['slot-kin-v', 'slot-kin-t'],
      constantIds: [],
      rhs: 'v * t',
      guards: ['t > 0'],
      stepTemplates: ['① 将速度换算为 m/s (如 72 km/h = 20 m/s)', '② 计算 s = v·t (m)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-kin-vrel',
      title: '求甲相对乙的同向相对速度 v_rel = v_甲 - v_乙',
      targetSlotId: 'slot-kin-vrel',
      inputSlotIds: ['slot-kin-v1', 'slot-kin-v2'],
      constantIds: [],
      rhs: 'v1 - v2',
      guards: [],
      stepTemplates: ['① 分别绑定甲速度与乙速度并换算为 m/s', '② 计算 v_甲 - v_乙'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-kin-72kmh',
      solveFormId: 'sf-kin-s',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '物体以 72 km/h 的速度行驶 10 s，求位移。',
      knownInputs: { 'slot-kin-v': { value: 72, unitId: 'km/h' }, 'slot-kin-t': { value: 10, unitId: 's' } },
      targetKindId: 'distance',
      expectedValue: 200,
      expectedUnitId: 'm',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '72 km/h = 20 m/s，10 s 位移 200 m',
    },
  ],
});

addEntry({
  id: 'formula-mech-kinetic-energy',
  title: '平动动能公式',
  subject: '基础力学',
  displayTex: 'E_k = \\frac{1}{2} m v^2',
  displayText: 'E_k = 0.5 · m · v²',
  keywords: ['动能', '质量', '速度', '机械能'],
  notes: '经典低速宏观物体动能公式。',
  source: '基础力学',
  slots: [
    { slotId: 'slot-ke-e', localVarId: 'ek', displaySymbol: 'E_k', kindId: 'energy', definition: '动能', canonicalUnitId: 'J', domain: { min: 0, minInclusive: true } },
    { slotId: 'slot-ke-m', localVarId: 'm', displaySymbol: 'm', kindId: 'mass', definition: '质量', canonicalUnitId: 'kg', domain: { min: 0, minInclusive: false } },
    { slotId: 'slot-ke-v', localVarId: 'v', displaySymbol: 'v', kindId: 'speed', definition: '速率', canonicalUnitId: 'm/s', domain: {} },
  ],
  solveForms: [
    {
      solveFormId: 'sf-ke',
      title: '计算动能 E_k = 0.5·m·v²',
      targetSlotId: 'slot-ke-e',
      inputSlotIds: ['slot-ke-m', 'slot-ke-v'],
      constantIds: [],
      rhs: '0.5 * m * v^2',
      guards: ['m > 0'],
      stepTemplates: ['① 统一 m (kg) 与 v (m/s)', '② 计算 0.5·m·v² (J)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-ke-1',
      solveFormId: 'sf-ke',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '质量 2 kg 物体速度 72 km/h，求动能。',
      knownInputs: { 'slot-ke-m': { value: 2, unitId: 'kg' }, 'slot-ke-v': { value: 72, unitId: 'km/h' } },
      targetKindId: 'energy',
      expectedValue: 400,
      expectedUnitId: 'J',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '400 J',
    },
  ],
});

addEntry({
  id: 'formula-circuit-ohm',
  title: '直流欧姆定律',
  subject: '直流电路',
  displayTex: 'U = I R,\\quad I = \\frac{U}{R},\\quad R = \\frac{U}{I}',
  displayText: 'U = I·R；I = U / R；R = U / I',
  keywords: ['欧姆定律', '直流电路', '电压', '电流', '电阻'],
  notes: '适用于线性纯电阻元件。',
  source: '基础直流电路',
  slots: [
    { slotId: 'slot-ohm-u', localVarId: 'u', displaySymbol: 'U', kindId: 'voltage', definition: '电阻两端电压', canonicalUnitId: 'V', domain: {} },
    { slotId: 'slot-ohm-i', localVarId: 'i', displaySymbol: 'I', kindId: 'current', definition: '流过电阻电流', canonicalUnitId: 'A', domain: { nonzero: true } },
    { slotId: 'slot-ohm-r', localVarId: 'r', displaySymbol: 'R', kindId: 'resistance', definition: '电阻阻值', canonicalUnitId: 'Ω', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-ohm-u',
      title: '求电压 U = I·R',
      targetSlotId: 'slot-ohm-u',
      inputSlotIds: ['slot-ohm-i', 'slot-ohm-r'],
      constantIds: [],
      rhs: 'i * r',
      guards: ['r > 0'],
      stepTemplates: ['① 统一 I (A) 与 R (Ω)', '② 计算 U = I·R (V)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-ohm-i',
      title: '求电流 I = U / R',
      targetSlotId: 'slot-ohm-i',
      inputSlotIds: ['slot-ohm-u', 'slot-ohm-r'],
      constantIds: [],
      rhs: 'u / r',
      guards: ['r > 0'],
      stepTemplates: ['① 统一 U (V) 与 R (Ω)', '② 计算 I = U / R (A)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-ohm-1',
      solveFormId: 'sf-ohm-i',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '12 V 直流电压加在 4 Ω 电阻上，求电流。',
      knownInputs: { 'slot-ohm-u': { value: 12, unitId: 'V' }, 'slot-ohm-r': { value: 4, unitId: 'Ω' } },
      targetKindId: 'current',
      expectedValue: 3,
      expectedUnitId: 'A',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '3 A',
    },
  ],
});

addEntry({
  id: 'formula-circuit-power',
  title: '直流电功率公式',
  subject: '直流电路',
  displayTex: 'P = U I = I^2 R = \\frac{U^2}{R}',
  displayText: 'P = U·I = I²·R = U² / R',
  keywords: ['电功率', '直流电路', '功率', 'mW', 'MW', '电压', '电流', '电阻'],
  notes: '注意严格区分功率单位 mW (10^-3 W) 与 MW (10^6 W)。',
  source: '基础直流电路',
  slots: [
    { slotId: 'slot-cp-p', localVarId: 'p', displaySymbol: 'P', kindId: 'power', definition: '直流电功率', canonicalUnitId: 'W', domain: { min: 0, minInclusive: true } },
    { slotId: 'slot-cp-u', localVarId: 'u', displaySymbol: 'U', kindId: 'voltage', definition: '电压', canonicalUnitId: 'V', domain: {} },
    { slotId: 'slot-cp-i', localVarId: 'i', displaySymbol: 'I', kindId: 'current', definition: '电流', canonicalUnitId: 'A', domain: {} },
    { slotId: 'slot-cp-r', localVarId: 'r', displaySymbol: 'R', kindId: 'resistance', definition: '电阻', canonicalUnitId: 'Ω', domain: { min: 0, minInclusive: false, nonzero: true } },
  ],
  solveForms: [
    {
      solveFormId: 'sf-cp-ui',
      title: '由电压 U 与电流 I 求电功率 P = U·I',
      targetSlotId: 'slot-cp-p',
      inputSlotIds: ['slot-cp-u', 'slot-cp-i'],
      constantIds: [],
      rhs: 'u * i',
      guards: [],
      stepTemplates: ['① 换算 U (V) 与 I (A)', '② 计算 P = U·I (W)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-cp-i2r',
      title: '由电流 I 与电阻 R 求电功率 P = I²·R',
      targetSlotId: 'slot-cp-p',
      inputSlotIds: ['slot-cp-i', 'slot-cp-r'],
      constantIds: [],
      rhs: 'i^2 * r',
      guards: ['r > 0'],
      stepTemplates: ['① 计算 P = I²·R (W)'],
      reviewed: true,
    },
    {
      solveFormId: 'sf-cp-u2r',
      title: '由电压 U 与电阻 R 求电功率 P = U² / R',
      targetSlotId: 'slot-cp-p',
      inputSlotIds: ['slot-cp-u', 'slot-cp-r'],
      constantIds: [],
      rhs: 'u^2 / r',
      guards: ['r > 0'],
      stepTemplates: ['① 计算 P = U² / R (W)'],
      reviewed: true,
    },
  ],
  examples: [
    {
      exampleId: 'ex-cp-1',
      solveFormId: 'sf-cp-ui',
      kind: EXAMPLE_KIND.COMPLETE,
      promptText: '直流电压 10 V，电流 200 mA，求电功率。',
      knownInputs: { 'slot-cp-u': { value: 10, unitId: 'V' }, 'slot-cp-i': { value: 200, unitId: 'mA' } },
      targetKindId: 'power',
      expectedValue: 2,
      expectedUnitId: 'W',
      tolerance: 1e-6,
      expectedStatus: 'computable',
      notes: '2 W',
    },
  ],
});

// ==================== 4. 《激光器件及测试技术》讲义“仅查阅”核心知识卡（忠于 197 页讲义） ====================

const referenceEntries: FormulaBuilderSpec[] = [
  {
    id: 'ref-surface-defects',
    title: '表面疵病检测方法与分类标准',
    subject: '激光器件及测试技术',
    displayTex: '\\text{检测法} = \\{\\text{目视法、滤波成像法、掠射法、散射能量分析法、频谱分析法、机器视觉法}\\}',
    displayText: '检测方法：目视法、滤波成像法、掠射法、散射能量分析法、频谱分析法、机器视觉法',
    readOnlyReference: true,
    keywords: ['表面疵病', '目视法', '滤波成像法', '掠射法', '散射能量分析法', '频谱分析法', '机器视觉法', '划痕', '麻点'],
    notes: '【仅查阅 · 讲义 1.1 & 1.3】表面疵病检测方法主要包括：目视法、滤波成像法、掠射法、散射能量分析法、频谱分析法、机器视觉法等。分类界限：长宽比大于 4:1 为划痕，小于 4:1 为麻点；划痕以 2 mm 为界分长划痕与短划痕。',
    source: '《激光器件及测试技术》第1章 1.1 & 1.3（第1~3页）',
  },
  {
    id: 'ref-spectrophotometer',
    title: '分光光度计四大组成部分',
    subject: '激光器件及测试技术',
    displayTex: '\\text{分光光度计} = \\text{光源部分} + \\text{分光系统} + \\text{光度计部分} + \\text{检测记录}',
    displayText: '分光光度计组成：光源部分、分光系统、光度计部分、检测记录',
    readOnlyReference: true,
    keywords: ['分光光度计', '光源部分', '分光系统', '光度计部分', '检测记录'],
    notes: '【仅查阅 · 讲义第16页】分光光度计大体上都由光源部分、分光系统、光度计部分和检测记录四部分组成。配 VW 或 VN 绝对反射附件测反射比不确定度约 0.1%。',
    source: '《激光器件及测试技术》第2章 2.2/2.3（第16页）',
  },
  {
    id: 'ref-transmittance-geometry',
    title: '测量透射比的九种几何条件',
    subject: '激光器件及测试技术',
    displayTex: '\\text{入/出射组合 } \\{ \\text{定向、圆锥、半球} \\} \\times \\{ \\text{定向、圆锥、半球} \\} = 9\\text{ 种}',
    displayText: '9种几何条件：双定向、定向-圆锥、定向-半球、圆锥-定向、双圆锥、圆锥-半球、半球-定向、半球-圆锥、双半球',
    readOnlyReference: true,
    keywords: ['透射比', '几何条件', '九种', '双定向', '定向-圆锥', '定向-半球', '双半球', '积分球'],
    notes: '【仅查阅 · 讲义 2.2（第15页）】测量透射比有九种几何条件：双定向透射比、定向-圆锥透射比、定向-半球透射比、圆锥-定向透射比、双圆锥透射比、圆锥-半球透射比、半球-定向透射比、半球-圆锥透射比、双半球透射比。',
    source: '《激光器件及测试技术》第2章 2.2（第15页）',
  },
  {
    id: 'ref-polarization-forms',
    title: '偏振光的常见形式与偏振测量',
    subject: '激光器件及测试技术',
    displayTex: '\\text{偏振光两种常见形式}: \\text{线偏振光} \\;\\text{与}\\; \\text{椭圆偏振光}\\;(\\text{圆偏振光为其特例})',
    displayText: '常见两种形式：线偏振光、椭圆偏振光（圆偏振光为椭圆偏振光特例）',
    readOnlyReference: true,
    keywords: ['偏振光', '线偏振光', '椭圆偏振光', '圆偏振光', '偏振态', '检偏器'],
    notes: '【仅查阅 · 讲义 3.2（第27页）】偏振光中有两种常见的形式，一种是线偏振光，另一种是椭圆偏振光（圆偏振光为椭圆偏振光的特例；另有部分偏振光）。',
    source: '《激光器件及测试技术》第3章 3.2（第27页）',
  },
  {
    id: 'ref-lidt-online-microscope',
    title: '激光损伤探测在线显微镜法优缺点',
    subject: '激光器件及测试技术',
    displayTex: '\\text{在线显微镜法}: \\text{直接成像、可靠性高、数据压缩、自动程序} \\;/\\; \\text{费用高、响应慢(10 ms)}',
    displayText: '优点：直接成像、最高可靠性、数据压缩、适合自动程序；缺点：试验费用高、反应时间慢(10ms量级)',
    readOnlyReference: true,
    keywords: ['在线显微镜法', '激光损伤探测', '直接成像', '反应时间慢', '10ms', '试验费用高'],
    notes: '【仅查阅 · 讲义第4章（第79页表）】在线显微镜法优点：1.直接成像；2.对于表面测试可获得最高的可靠性；3.可进行复杂数据压缩；4.适合自动程序。缺点：1.试验费用高；2.反应时间慢（10 ms 量级）。',
    source: '《激光器件及测试技术》第4章（第79页）',
  },
  {
    id: 'ref-interferometer-pv-rms',
    title: '干涉仪面形评价参数与表面粗糙度要素',
    subject: '激光器件及测试技术',
    displayTex: '\\text{面形}: \\text{PV (峰谷值偏差)},\\; \\text{RMS (均方根偏差)}\\quad|\\quad \\text{高频要素}: \\text{评定基准线、取样长度、评定长度}',
    displayText: '干涉仪参数：峰谷值偏差 (PV) 与均方根偏差 (RMS)；高频粗糙度三要素：评定基准线、取样长度、评定长度',
    readOnlyReference: true,
    keywords: ['干涉仪', 'PV', 'RMS', '峰谷值偏差', '均方根偏差', '表面质量高频', '评定基准线', '取样长度', '评定长度'],
    notes: '【仅查阅 · 讲义 6.2 & 6.4.4】干涉仪一般给出峰谷值偏差(PV)和均方根偏差(RMS)来评价光学元件面形质量。表面质量高频评价参数（粗糙度，周期 < 0.12 mm）需确定的要素包括：评定基准线的获取、取样长度和评定长度的确定（以及评价参数合理选用）。',
    source: '《激光器件及测试技术》第6章 6.2 & 6.4.4',
  },
  {
    id: 'ref-laser-characteristics',
    title: '激光基本特性与高能激光器四大组成',
    subject: '激光器件及测试技术',
    displayTex: '\\text{激光特性}=\\{\\text{单色性、相干性、方向性、高亮度}\\},\\;\\text{高能激光}=\\{\\text{谐振腔、增益介质、泵浦源、冷却系统}\\}',
    displayText: '激光特性：单色性、相干性、方向性、高亮度；高能激光器组成：谐振腔、增益介质、泵浦源、冷却系统',
    readOnlyReference: true,
    keywords: ['激光特性', '单色性', '相干性', '方向性', '高亮度', '高能激光', '谐振腔', '增益介质', '泵浦源', '冷却系统'],
    notes: '【仅查阅 · 讲义概论】激光四大特性：单色性、相干性、方向性、高亮度。高能激光器一般由谐振腔、增益介质、泵浦源与冷却系统（热管理）四部分组成。',
    source: '《激光器件及测试技术》课程讲义',
  },
  {
    id: 'ref-longitudinal-mode',
    title: '纵模选择器件与激光参数三维评价体系',
    subject: '激光器件及测试技术',
    displayTex: '\\text{选纵模}: \\{\\text{窄带介质膜、光栅、棱镜}\\}\\quad|\\quad\\text{强度:功率/能量；空域:光束质量；时域:脉宽/重频}',
    displayText: '选纵模器件：窄带介质膜、光栅、棱镜（普通反射镜不选模）；评价维度：强度(功率或能量)、空域(光束质量)、时域(脉宽或重频)',
    readOnlyReference: true,
    keywords: ['选择纵模', '纵模', '窄带介质膜', '光栅', '棱镜', '评价激光参数', '强度', '空域', '时域', '光束质量', '功率或能量', '脉宽或重频'],
    notes: '【仅查阅】色散/窄带滤波元件（窄带介质膜、光栅、棱镜、F-P 标准具）可用于纵模选择，普通全反镜无选频选模能力。激光参量三大评价维度：强度（功率或能量）、空域（光束质量）、时域（脉宽或重频）。',
    source: '《激光器件及测试技术》课程讲义',
  },
  {
    id: 'ref-ultrafast-pulse-width',
    title: '皮秒/飞秒超短脉冲宽度测量设备',
    subject: '激光器件及测试技术',
    displayTex: '\\text{ps / fs 脉宽测量} \\Rightarrow \\text{自相关仪} \\;/\\; \\text{FROG 仪}',
    displayText: '皮秒、飞秒脉宽常用设备：自相关仪、FROG 仪（频率分辨光学开关）',
    readOnlyReference: true,
    keywords: ['皮秒', '飞秒', '脉冲宽度', '脉宽', '自相关仪', 'FROG'],
    notes: '【仅查阅】光电探测器+示波器受电子学带宽限制，难以分辨皮秒、飞秒超短脉冲；测量 ps/fs 激光脉宽常用光学非线性相关设备：自相关仪、FROG 仪。',
    source: '《激光器件及测试技术》第8章/超快测量',
  },
  {
    id: 'ref-lidt-metrics',
    title: '激光损伤阈值表征参量',
    subject: '激光器件及测试技术',
    displayTex: '\\text{LIDT 表征}: \\text{能量密度 (J/cm}^2\\text{)、峰值功率密度 (W/cm}^2\\text{)、线功率密度、强度}',
    displayText: '损伤阈值表征参数：能量密度、峰值功率密度、线功率密度、强度',
    readOnlyReference: true,
    keywords: ['激光损伤阈值', '表征', '线功率密度', '峰值功率密度', '能量密度', '强度'],
    notes: '【仅查阅 · 讲义第4章】脉冲激光通常用能量密度 (J/cm²) 或峰值功率密度 (W/cm²) 表征激光损伤阈值；连续激光或特定光学元件亦使用功率密度/强度或线功率密度（如 W/cm）。',
    source: '《激光器件及测试技术》第4章',
  },
  {
    id: 'ref-high-power-meter',
    title: '激光功率计分类与超高功率激光测量选型',
    subject: '激光器件及测试技术',
    displayTex: '\\text{功率计分类}: \\text{光电型、热释电型、光辐射计型、体吸收型、流水式}\\;(\\text{超高功率: 流水式、光压式})',
    displayText: '超高功率激光测量常用类型：流水式（量热计）、光压式功率计',
    readOnlyReference: true,
    keywords: ['超高功率', '功率计', '流水式', '光压式', '光电式', '热释电型'],
    notes: '【仅查阅 · 讲义 7.1】功率计五大类：光电型、热释电型、光辐射计型、体吸收型、流水式。面对千瓦至万瓦级以上超高功率激光，常规光电/热释电探头易损坏，一般选用流水式（水冷量热）或光压式功率计。',
    source: '《激光器件及测试技术》第7章 7.1',
  },
  {
    id: 'ref-far-field-beam-quality',
    title: '远场光束质量评价指标体系',
    subject: '激光器件及测试技术',
    displayTex: '\\text{远场评价} = \\{\\text{斯特列尔比 } S_R,\\; \\text{衍射极限倍率 } \\beta,\\; M^2 \\text{因子},\\; \\text{PIB/BQ},\\; \\text{聚焦光斑与发散角}\\}',
    displayText: '远场光束质量指标：斯特列尔比 S_R、衍射极限倍率 β 因子、光束质量 M² 因子、PIB/BQ、聚焦光斑尺寸与远场发散角',
    readOnlyReference: true,
    keywords: ['远场光束质量', '斯特列尔比', 'M2因子', 'β因子', '波前分布', 'RMS'],
    notes: '【仅查阅 · 讲义 9.2（第153页）】讲义 9.2 明确列举远场质量评价包括：聚焦光斑尺寸和远场发散角、斯特列尔比 S_R、桶中功率 PIB、桶中功率比 BQ、衍射极限倍率因子 β（M² 为 9.3 传输质量指标，亦常联合用于远场发散角评价；波前分布 RMS 主要用于近场相位质量）。',
    source: '《激光器件及测试技术》第9章 9.2 & 9.3',
  },
  {
    id: 'ref-raman-scattering',
    title: '拉曼散射原理',
    subject: '激光器件及测试技术',
    displayTex: '\\nu_{\\text{Stokes}} = \\nu_0 - \\nu_m,\\quad \\nu_{\\text{Anti-Stokes}} = \\nu_0 + \\nu_m',
    displayText: '非弹性散射：光子与介质分子交换振动/转动能量，频移 Δν = ±ν_m',
    readOnlyReference: true,
    keywords: ['拉曼散射', '斯托克斯', '反斯托克斯', '非弹性散射', '分子振动'],
    notes: '【仅查阅 · 简答2】拉曼散射是光与物质相互作用产生的一种非弹性散射效应：单色激光入射介质后，绝大部分光子发生频率不变的弹性瑞利散射，极少数光子与介质分子发生非弹性碰撞并交换能量（使分子从基态跃迁到激发态或反之），导致散射光频率相对入射光频率 ν₀ 发生红移（斯托克斯线 ν₀-ν_m）或蓝移（反斯托克斯线 ν₀+ν_m）。拉曼频移 Δν 仅取决于分子的振动、转动能级结构，与入射波长无关，可用于物质成分与分子结构鉴别。',
    source: '光学与激光测试基础（2025-2026 期末简答2）',
  },
  {
    id: 'ref-uv-laser-hazard',
    title: '紫外激光(180~400 nm)对眼和皮肤的危害及防护要点',
    subject: '激光器件及测试技术',
    displayTex: '\\text{UVC(180-280) / UVB(280-315)}\\to\\text{角膜炎、红斑};\\; \\text{UVA(315-400)}\\to\\text{白内障、光敏灼伤}',
    displayText: '180~315nm：眼致光致角膜炎，皮肤致红斑/老化/色素沉着；315~400nm：眼致光化学白内障，皮肤致色素加深/光敏/灼伤',
    readOnlyReference: true,
    keywords: ['紫外', '180', '400', '人眼', '皮肤', '危害', '光致角膜炎', '白内障', '红斑', '表10.3-2'],
    notes: '【仅查阅 · 讲义表 10.3-2（第170页）】① 紫外辐射 C (180~280 nm) 与 B (280~315 nm)：眼睛主要产生光致角膜炎（电光性眼炎）；皮肤主要引起红斑（阳光灼伤）、加速皮肤老化过程、色素沉着。② 紫外辐射 A (315~400 nm)：可穿透角膜到达晶状体，对眼睛造成光化学白内障；对皮肤引起色素加深、光敏感作用及皮肤灼伤。③ 355 nm 连续激光（直径 3 mm，功率 3 W）辐照度约 42.44 W/cm²，对照 UVA MPE = 1 mW/cm² 得所需 OD = log₁₀(42441) ≈ 4.63，应选 OD ≥ 5 护目镜。',
    source: '《激光器件及测试技术》第10章 表10.3-2（第170页）',
  },
];

for (const ref of referenceEntries) {
  addEntry(ref);
}

const basePack: Omit<FormulaPack, 'checksum'> = {
  packFormatVersion: '1.0',
  packId: 'pack-laser-course-v1',
  packVersion: '1.0.0',
  dictionaryVersion: '1.0.0',
  constantsVersion: '2026.11-bipm-gb',
  createdAt: NOW,
  quantityKinds,
  aliases,
  units,
  constants,
  formulas,
  revisions,
};

const checksum = computeFormulaPackChecksum(basePack);
const fullPack: FormulaPack = { ...basePack, checksum };

writeFileSync(OUT_PATH, JSON.stringify(fullPack, null, 2) + '\n', 'utf8');
console.log(
  `已生成完整课程种子包: ${OUT_PATH}\n` +
    `- 公式与知识卡总数: ${fullPack.formulas.length} 条\n` +
    `- 单位定义: ${fullPack.units.length} 项\n` +
    `- 物理常量: ${fullPack.constants.length} 项\n` +
    `- 校验摘要: ${fullPack.checksum}`,
);
