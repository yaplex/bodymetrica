export type WeightUnits = 'kg' | 'lb';

const POUNDS_IN_KG = 2.20462;

/** Weights are stored in kg; these convert to and from the units the user sees. */
export class WeightConvertor {
    static toKg(weight: number, units: WeightUnits): number {
        return units === 'lb' ? weight / POUNDS_IN_KG : weight;
    }

    static fromKg(weightInKg: number, units: WeightUnits): number {
        return units === 'lb' ? weightInKg * POUNDS_IN_KG : weightInKg;
    }
}
