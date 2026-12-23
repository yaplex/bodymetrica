import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { config } from 'src/environments/environment'
import { NewWeightLog, WeightLog } from './weight-log/weight-log.model';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WeightLogService {

  constructor(private http: HttpClient) { }

  getRecentRecords(): Observable<WeightLog[]> {
    return this.http.get<WeightLog[]>(`${config.apiUri}/WeightLog`);
  }

  addNewRecord(weightLog: NewWeightLog): Observable<unknown> {
    return this.http.post(`${config.apiUri}/WeightLog`, weightLog);
  }
}
