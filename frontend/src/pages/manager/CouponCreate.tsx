import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCoupons } from '../../hooks/manager/useCoupons';

const CouponCreate: React.FC = () => {
  const navigate = useNavigate();
  const { createCoupon, loading, error } = useCoupons();
  const [successMessage, setSuccessMessage] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    code: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: '',
    minOrderValue: '',
    maxDiscount: '',
    usageLimit: '100',
    validFrom: new Date().toISOString().split('T')[0],
    validTo: '',
    isActive: true
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
    
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.code.trim()) {
      errors.code = 'Coupon code is required';
    } else if (formData.code.trim().length < 3) {
      errors.code = 'Coupon code must be at least 3 characters';
    }

    const discountValue = Number(formData.discountValue);
    if (!formData.discountValue || isNaN(discountValue) || discountValue <= 0) {
      errors.discountValue = 'Discount value must be greater than 0';
    }
    if (formData.discountType === 'percentage' && discountValue > 100) {
      errors.discountValue = 'Percentage discount cannot exceed 100%';
    }

    const minOrderValue = Number(formData.minOrderValue);
    if (formData.minOrderValue === '' || isNaN(minOrderValue) || minOrderValue < 0) {
      errors.minOrderValue = 'Minimum order value must be 0 or greater';
    }

    if (formData.maxDiscount) {
      const maxDiscount = Number(formData.maxDiscount);
      if (isNaN(maxDiscount) || maxDiscount <= 0) {
        errors.maxDiscount = 'Max discount must be greater than 0';
      }
    }

    const usageLimit = Number(formData.usageLimit);
    if (!formData.usageLimit || isNaN(usageLimit) || usageLimit < 1) {
      errors.usageLimit = 'Usage limit must be at least 1';
    }

    if (!formData.validFrom) {
      errors.validFrom = 'Valid from date is required';
    }
    if (!formData.validTo) {
      errors.validTo = 'Valid to date is required';
    }
    if (formData.validFrom && formData.validTo) {
      const fromDate = new Date(formData.validFrom);
      const toDate = new Date(formData.validTo);
      if (toDate <= fromDate) {
        errors.validTo = 'End date must be after start date';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('🔵 Form Data:', formData);
    
    if (!validateForm()) {
      console.log('❌ Validation failed:', validationErrors);
      return;
    }

    try {
      // Parse dates properly
      const validFromDate = new Date(formData.validFrom);
      const validToDate = new Date(formData.validTo);
      
      // Set time to start of day for validFrom and end of day for validTo
      validFromDate.setHours(0, 0, 0, 0);
      validToDate.setHours(23, 59, 59, 999);

      const submitData: any = {
        code: formData.code.trim().toUpperCase(),
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        minOrderValue: Number(formData.minOrderValue),
        usageLimit: Number(formData.usageLimit),
        validFrom: validFromDate.toISOString(),
        validTo: validToDate.toISOString(),
        isActive: formData.isActive
      };

      // Only add maxDiscount if it has a value
      if (formData.maxDiscount && formData.maxDiscount.trim() !== '') {
        const maxDiscountValue = Number(formData.maxDiscount);
        if (!isNaN(maxDiscountValue) && maxDiscountValue > 0) {
          submitData.maxDiscount = maxDiscountValue;
        }
      }

      console.log('📤 Submitting coupon data:', submitData);
      console.log('📊 Data types:', Object.keys(submitData).reduce((acc, key) => {
        acc[key] = typeof submitData[key];
        return acc;
      }, {} as Record<string, string>));
      
      const result = await createCoupon(submitData);
      console.log('✅ Coupon created successfully:', result);
      
      setSuccessMessage('Coupon created successfully!');

      setTimeout(() => {
        navigate('/manager/coupons', {
          state: {
            message: 'Coupon created successfully!',
            refresh: true
          }
        });
      }, 1000);
    } catch (err: any) {
      console.error('❌ Failed to create coupon:', err);
      console.error('📋 Full error:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status
      });

      if (err.response?.data) {
        const errorData = err.response.data;
        
        if (errorData.validationErrors) {
          const serverErrors: Record<string, string> = {};
          Object.keys(errorData.validationErrors).forEach(key => {
            serverErrors[key] = errorData.validationErrors[key].message || errorData.validationErrors[key];
          });
          setValidationErrors(serverErrors);
        }
        
        alert(`❌ Error: ${errorData.message || 'Failed to create coupon'}`);
      } else {
        alert('❌ Network error. Please check your connection and try again.');
      }
    }
  };

  const handleCancel = () => {
    navigate('/manager/coupons');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Coupon</h1>
          <p className="text-gray-600 mt-1">Add a new discount code</p>
        </div>
        <button
          onClick={handleCancel}
          className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>

      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="ml-3 text-sm text-green-800">{successMessage}</p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="ml-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Coupon Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="code"
              value={formData.code}
              onChange={handleChange}
              required
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.code ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="SUMMER2024"
            />
            {validationErrors.code && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.code}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Discount Type <span className="text-red-500">*</span>
            </label>
            <select
              name="discountType"
              value={formData.discountType}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (₫)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Discount Value <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="discountValue"
              value={formData.discountValue}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.discountValue ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder={formData.discountType === 'percentage' ? '10' : '10.000'}
            />
            {validationErrors.discountValue && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.discountValue}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Order Value <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="minOrderValue"
              value={formData.minOrderValue}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.minOrderValue ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0.00"
            />
            {validationErrors.minOrderValue && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.minOrderValue}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Discount (Optional)
            </label>
            <input
              type="number"
              name="maxDiscount"
              value={formData.maxDiscount}
              onChange={handleChange}
              min="0"
              step="0.01"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.maxDiscount ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Leave empty for no limit"
            />
            {validationErrors.maxDiscount && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.maxDiscount}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              For percentage discounts only
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Usage Limit <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="usageLimit"
              value={formData.usageLimit}
              onChange={handleChange}
              required
              min="1"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.usageLimit ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {validationErrors.usageLimit && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.usageLimit}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Valid From <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="validFrom"
              value={formData.validFrom}
              onChange={handleChange}
              required
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.validFrom ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {validationErrors.validFrom && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.validFrom}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Valid To <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="validTo"
              value={formData.validTo}
              onChange={handleChange}
              required
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                validationErrors.validTo ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {validationErrors.validTo && (
              <p className="mt-1 text-sm text-red-600">{validationErrors.validTo}</p>
            )}
          </div>
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label className="ml-2 text-sm text-gray-700">
            Active (available for use immediately)
          </label>
        </div>

        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={handleCancel}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Coupon'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CouponCreate;