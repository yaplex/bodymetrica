export interface NewBloodPressureLog {
    systolic: number;
    diastolic: number;
    pulse: number;
    note: string | null;
    recordDate: Date;
}

/** A saved reading as the API returns it. */
export interface BloodPressureLog {
    id: string;
    systolic: number;
    diastolic: number;
    pulse: number;
    note: string | null;
    recordDate: string;
}
