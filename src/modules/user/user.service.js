import bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS, ROLES } from '../../config/constants.js';
import { AppError } from '../../utils/AppError.js';
import * as userRepo from './user.repository.js';

/**
 * List users — scoped by role.
 * clinic_admin sees their clinic's users; super_admin sees all.
 */
export const listUsers = async (currentUser, paginationOpts) => {
    if (currentUser.role === ROLES.SUPER_ADMIN) {
        return userRepo.findAll(paginationOpts);
    }
    return userRepo.findByClinicId(currentUser.clinic_id, paginationOpts);
};

/**
 * Create a doctor user within the admin's clinic.
 */
export const createUser = async (currentUser, { email, password, role, fullName }) => {
    // Check email uniqueness
    const existing = await userRepo.findByEmail(email);
    if (existing) {
        throw new AppError('Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    return userRepo.create({
        clinicId: currentUser.clinic_id,
        email,
        hashedPassword,
        role,
        fullName,
    });
};
