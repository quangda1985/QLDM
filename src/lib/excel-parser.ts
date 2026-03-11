import * as XLSX from 'xlsx';

// ============ NVL (Nguyên Vật Liệu) ============

export interface DinhMucRow {
    month: number;
    year: number;
    breweryId: string;
    beerCode: string;
    beerName: string;
    nvlGroupName: string;
    nvlGroupCode: string;
    dinhMuc: number;
    sanLuong: number;
    giaThanh: number;
    donGiaTB: number;
}

// ============ Energy (Năng lượng quy đổi) ============

export interface EnergyRow {
    month: number;
    breweryId: string;
    energyCode: string;   // DIEN, NUOC, HOI, solar, DAU, THAN
    energyName: string;   // Điện, Nước, Hơi, solar, Dầu, Than
    dinhMuc: number;      // Định mức/1000L lager (đã quy đổi)
}

// ============ Parse Results ============

export interface ParseResult<T = DinhMucRow> {
    success: boolean;
    data: T[];
    rowCount: number;
    error?: string;
    fileType: 'nvl' | 'energy' | 'unknown';
}

// Column definitions
const NVL_COLUMNS = [
    'Tháng', 'Năm', 'Mã nhà máy', 'Mã loại bia', 'Tên loại bia',
    'Tên nhóm NVL', 'Mã nhóm NVL', 'Định mức', 'Sản lượng', 'Giá thành', 'Đơn giá TB'
];

const ENERGY_COLUMNS = ['Tháng', 'Mã nhà máy', 'Mã nhóm', 'Tên nhóm', 'Định mức'];

/**
 * Auto-detect file type based on column headers
 */
export function detectFileType(buffer: ArrayBuffer): 'nvl' | 'energy' | 'unknown' {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { range: 0 });

    if (jsonData.length === 0) return 'unknown';

    const headers = Object.keys(jsonData[0]);

    // Check for energy file (5 columns: Tháng, Mã nhà máy, Mã nhóm, Tên nhóm, Định mức)
    const hasEnergyHeaders = ENERGY_COLUMNS.every(col => headers.includes(col));
    const hasNVLHeaders = NVL_COLUMNS.every(col => headers.includes(col));

    if (hasNVLHeaders) return 'nvl';
    if (hasEnergyHeaders && headers.length <= 6) return 'energy';
    return 'unknown';
}

/**
 * Parse NVL file (DM_nguyenvatlieu)
 */
export function parseNVLFile(buffer: ArrayBuffer): ParseResult<DinhMucRow> {
    try {
        const workbook = XLSX.read(buffer, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);

        if (jsonData.length === 0) {
            return { success: false, data: [], rowCount: 0, error: 'File rỗng', fileType: 'nvl' };
        }

        const headers = Object.keys(jsonData[0]);
        const missingCols = NVL_COLUMNS.filter(col => !headers.includes(col));
        if (missingCols.length > 0) {
            return { success: false, data: [], rowCount: 0, error: `Thiếu cột: ${missingCols.join(', ')}`, fileType: 'nvl' };
        }

        const data: DinhMucRow[] = jsonData.map((row) => ({
            month: Number(row['Tháng']) || 0,
            year: Number(row['Năm']) || 0,
            breweryId: String(row['Mã nhà máy'] || ''),
            beerCode: String(row['Mã loại bia'] || ''),
            beerName: String(row['Tên loại bia'] || ''),
            nvlGroupName: String(row['Tên nhóm NVL'] || ''),
            nvlGroupCode: String(row['Mã nhóm NVL'] || ''),
            dinhMuc: Number(row['Định mức']) || 0,
            sanLuong: Number(row['Sản lượng']) || 0,
            giaThanh: Number(row['Giá thành']) || 0,
            donGiaTB: Number(row['Đơn giá TB']) || 0,
        }));

        return { success: true, data, rowCount: data.length, fileType: 'nvl' };
    } catch (err) {
        return { success: false, data: [], rowCount: 0, error: `Lỗi đọc file: ${err instanceof Error ? err.message : 'Unknown'}`, fileType: 'nvl' };
    }
}

/**
 * Parse Energy file (DM_nangluong_quydoi_lager)
 * Columns: Tháng, Mã nhà máy, Mã nhóm, Tên nhóm, Định mức
 * Energy types: DIEN (Điện), NUOC (Nước), HOI (Hơi), solar, DAU (Dầu), THAN (Than)
 */
export function parseEnergyFile(buffer: ArrayBuffer): ParseResult<EnergyRow> {
    try {
        const workbook = XLSX.read(buffer, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);

        if (jsonData.length === 0) {
            return { success: false, data: [], rowCount: 0, error: 'File rỗng', fileType: 'energy' };
        }

        const headers = Object.keys(jsonData[0]);
        const missingCols = ENERGY_COLUMNS.filter(col => !headers.includes(col));
        if (missingCols.length > 0) {
            return { success: false, data: [], rowCount: 0, error: `Thiếu cột: ${missingCols.join(', ')}`, fileType: 'energy' };
        }

        const data: EnergyRow[] = jsonData.map((row) => ({
            month: Number(row['Tháng']) || 0,
            breweryId: String(row['Mã nhà máy'] || ''),
            energyCode: String(row['Mã nhóm'] || ''),
            energyName: String(row['Tên nhóm'] || ''),
            dinhMuc: Number(row['Định mức']) || 0,
        }));

        return { success: true, data, rowCount: data.length, fileType: 'energy' };
    } catch (err) {
        return { success: false, data: [], rowCount: 0, error: `Lỗi đọc file: ${err instanceof Error ? err.message : 'Unknown'}`, fileType: 'energy' };
    }
}

/**
 * Auto-parse any supported Excel file
 */
export function parseExcelFile(buffer: ArrayBuffer): ParseResult<DinhMucRow> | ParseResult<EnergyRow> {
    const fileType = detectFileType(buffer);

    switch (fileType) {
        case 'nvl':
            return parseNVLFile(buffer);
        case 'energy':
            return parseEnergyFile(buffer);
        default:
            return {
                success: false,
                data: [],
                rowCount: 0,
                error: 'Không nhận dạng được loại file. Hỗ trợ: DM_nguyenvatlieu (11 cột) hoặc DM_nangluong_quydoi_lager (5 cột)',
                fileType: 'unknown'
            };
    }
}
