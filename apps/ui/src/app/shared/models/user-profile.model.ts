import { WeightUnits } from 'src/app/weight/weight-convertor.model';

export interface UserProfile {
    name: string | null;
    /** Null until the user picks a unit in Settings */
    weightUnits: WeightUnits | null;
}
