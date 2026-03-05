import { AppError } from '../../utils/AppError.js';
import * as clinicRepo from './clinic.repository.js';

export const getMyClinic = async (clinicId) => {
    const clinic = await clinicRepo.findByIdActive(clinicId);
    if (!clinic) {
        throw new AppError('Clinic not found', 404);
    }
    return clinic;
};

export const deactivateClinic = async (clinicId) => {
    return clinicRepo.updateById(clinicId, { is_active: false, subscription_status: 'canceled' });
};
