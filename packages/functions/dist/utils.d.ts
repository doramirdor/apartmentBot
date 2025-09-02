type Unit = Record<string, any>;
type Units = Array<Unit>;
interface UnitsData {
    count: number;
    unitModels: Units;
}
export declare function findNewApartments(): Promise<{
    status: string;
    data: string;
} | {
    status: string;
    data: UnitsData;
}>;
export {};
