type Unit = Record<string, any>;
type Units = Array<Unit>;
interface UnitsData {
    count: number;
    unitModels: Units;
}
export declare function findNewApartments(): Promise<{
    status: string;
    data: string;
    recipient: any;
} | {
    status: string;
    data: string;
    recipient?: undefined;
} | {
    status: string;
    data: UnitsData;
    recipient?: undefined;
}>;
export {};
