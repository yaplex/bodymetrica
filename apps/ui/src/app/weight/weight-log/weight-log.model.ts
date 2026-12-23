export interface NewWeightLog {
    /** Always in kg */
    weight: number;
    recordDate: Date;
}

/** A saved reading as the API returns it. */
export interface WeightLog {
    id: string;
    /** Always in kg */
    weight: number;
    recordDate: string;
}
