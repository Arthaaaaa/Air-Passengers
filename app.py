from flask import Flask, render_template, request, jsonify
import pandas as pd
import numpy as np
from datetime import datetime
import json
from statsmodels.tsa.seasonal import seasonal_decompose
from statsmodels.tsa.stattools import adfuller

app = Flask(__name__)

# Add error handler to prevent crashes (only for JSON endpoints)
@app.errorhandler(500)
def handle_500_error(e):
    import traceback
    error_msg = f"Server error: {str(e)}\n{traceback.format_exc()}"
    print(error_msg)
    # Only return JSON for API endpoints
    if request.path.startswith('/api/'):
        return jsonify({'error': str(e), 'message': 'An unexpected error occurred'}), 500
    # For other routes, let Flask handle it
    return e

# Load and preprocess data
try:
    df = pd.read_csv('AirPassengers.csv')
    # Handle Month column format (e.g., "1949-01")
    if 'Month' in df.columns:
        df['Date'] = pd.to_datetime(df['Month'], format='%Y-%m')
    elif 'Date' in df.columns:
        df['Date'] = pd.to_datetime(df['Date'])
    else:
        # If no date column, create one
        df['Date'] = pd.date_range(start='1949-01-01', periods=len(df), freq='M')
    
    # Ensure Passengers column exists
    if 'Passengers' not in df.columns:
        if 'passengers' in df.columns:
            df['Passengers'] = df['passengers']
        else:
            df['Passengers'] = df.iloc[:, 1] if len(df.columns) > 1 else df.iloc[:, 0]
    
    # Set Date as index for time series operations
    df_ts = df.set_index('Date')
    df_ts = df_ts['Passengers']
    
except Exception as e:
    print(f"Error loading data: {e}")
    # Create sample data if file doesn't exist
    dates = pd.date_range(start='1949-01-01', periods=144, freq='M')
    passengers = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118,
                  115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140,
                  145, 150, 178, 163, 172, 178, 199, 199, 184, 162, 146, 166,
                  171, 180, 193, 181, 183, 218, 230, 242, 209, 191, 172, 194,
                  196, 196, 236, 235, 229, 243, 264, 272, 237, 211, 180, 201,
                  204, 188, 235, 227, 234, 264, 302, 293, 259, 229, 203, 229,
                  242, 233, 267, 269, 270, 315, 364, 347, 312, 274, 237, 278,
                  284, 277, 317, 313, 318, 374, 413, 405, 355, 306, 271, 306,
                  315, 301, 356, 348, 355, 422, 465, 467, 404, 347, 305, 336,
                  340, 318, 362, 348, 363, 435, 491, 505, 404, 359, 310, 337,
                  360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405,
                  417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432]
    df = pd.DataFrame({'Date': dates, 'Passengers': passengers})
    df_ts = df.set_index('Date')['Passengers']

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/data')
def get_data():
    """API endpoint to get original time series data"""
    try:
        dates = df_ts.index.strftime('%Y-%m-%d').tolist()
        data = {
            'dates': dates,
            'passengers': df_ts.values.tolist()
        }
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/resampled')
def get_resampled():
    """API endpoint to get resampled data (Monthly)"""
    try:
        # Original monthly data
        dates_original = df_ts.index.strftime('%Y-%m-%d').tolist()
        passengers_original = df_ts.values.tolist()
        
        # Resampled data (already monthly, but we can show it for comparison)
        # In this case, since data is already monthly, we'll return the same
        dates_resampled = df_ts.resample('M').mean().index.strftime('%Y-%m-%d').tolist()
        passengers_resampled = df_ts.resample('M').mean().values.tolist()
        
        data = {
            'dates_original': dates_original,
            'passengers_original': passengers_original,
            'dates_resampled': dates_resampled,
            'passengers_resampled': passengers_resampled
        }
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/decomposition')
def get_decomposition():
    """API endpoint to get time series decomposition"""
    try:
        # Perform seasonal decomposition
        decomposition = seasonal_decompose(df_ts, model='multiplicative', period=12)
        
        dates = df_ts.index.strftime('%Y-%m-%d').tolist()
        
        data = {
            'dates': dates,
            'observed': df_ts.values.tolist(),
            'trend': decomposition.trend.fillna(0).values.tolist(),
            'seasonal': decomposition.seasonal.fillna(1).values.tolist(),
            'residual': decomposition.resid.fillna(0).values.tolist()
        }
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stationarity')
def get_stationarity():
    """API endpoint to get stationarity test results"""
    try:
        # Validate data exists
        if df_ts is None or len(df_ts) == 0:
            return jsonify({'error': 'No data available'}), 400
        
        # Ensure data is numeric and has no NaN values
        data_clean = df_ts.dropna()
        if len(data_clean) < 10:
            return jsonify({'error': 'Insufficient data for stationarity test (need at least 10 points)'}), 400
        
        # Perform Augmented Dickey-Fuller test
        try:
            adf_result = adfuller(data_clean, autolag='AIC')
        except Exception as adf_error:
            print(f"ADF test error: {adf_error}")
            return jsonify({'error': f'ADF test failed: {str(adf_error)}'}), 500
        
        # Validate ADF result
        if not adf_result or len(adf_result) < 2:
            return jsonify({'error': 'Invalid ADF test result'}), 500
        
        # Also calculate rolling statistics for visualization
        try:
            rolling_mean = df_ts.rolling(window=min(12, len(df_ts)//4)).mean()
            rolling_std = df_ts.rolling(window=min(12, len(df_ts)//4)).std()
        except Exception as roll_error:
            print(f"Rolling stats error: {roll_error}")
            rolling_mean = df_ts.copy()
            rolling_std = pd.Series([0] * len(df_ts), index=df_ts.index)
        
        dates = df_ts.index.strftime('%Y-%m-%d').tolist()
        
        # Fill NaN values using forward fill then backward fill
        try:
            rolling_mean_filled = rolling_mean.ffill().bfill().fillna(df_ts.mean() if not pd.isna(df_ts.mean()) else 0)
            rolling_std_filled = rolling_std.ffill().bfill().fillna(0)
        except Exception as fill_error:
            print(f"Fill error: {fill_error}")
            rolling_mean_filled = pd.Series([df_ts.mean()] * len(df_ts), index=df_ts.index)
            rolling_std_filled = pd.Series([0] * len(df_ts), index=df_ts.index)
        
        # Extract critical values safely
        critical_values = {}
        try:
            if len(adf_result) > 4 and adf_result[4] is not None:
                for key, value in adf_result[4].items():
                    try:
                        critical_values[str(key)] = float(value)
                    except (ValueError, TypeError):
                        pass
        except Exception as cv_error:
            print(f"Critical values extraction error: {cv_error}")
        
        # Build response data
        try:
            adf_stat = float(adf_result[0]) if adf_result[0] is not None and not pd.isna(adf_result[0]) else None
            p_val = float(adf_result[1]) if adf_result[1] is not None and not pd.isna(adf_result[1]) else None
            is_stationary = p_val < 0.05 if p_val is not None else False
        except (ValueError, TypeError) as conv_error:
            print(f"Value conversion error: {conv_error}")
            adf_stat = None
            p_val = None
            is_stationary = False
        
        # Safely convert to lists
        try:
            original_list = []
            for x in df_ts.values:
                try:
                    val = float(x) if not pd.isna(x) else 0.0
                    original_list.append(val)
                except (ValueError, TypeError):
                    original_list.append(0.0)
            
            rolling_mean_list = []
            for x in rolling_mean_filled.values:
                try:
                    val = float(x) if not pd.isna(x) else 0.0
                    rolling_mean_list.append(val)
                except (ValueError, TypeError):
                    rolling_mean_list.append(0.0)
            
            rolling_std_list = []
            for x in rolling_std_filled.values:
                try:
                    val = float(x) if not pd.isna(x) else 0.0
                    rolling_std_list.append(val)
                except (ValueError, TypeError):
                    rolling_std_list.append(0.0)
        except Exception as list_error:
            print(f"List conversion error: {list_error}")
            original_list = [0.0] * len(df_ts)
            rolling_mean_list = [0.0] * len(df_ts)
            rolling_std_list = [0.0] * len(df_ts)
        
        data = {
            'dates': dates,
            'original': original_list,
            'rolling_mean': rolling_mean_list,
            'rolling_std': rolling_std_list,
            'adf_statistic': adf_stat,
            'p_value': p_val,
            'critical_values': critical_values,
            'is_stationary': is_stationary
        }
        
        return jsonify(data)
        
    except Exception as e:
        import traceback
        error_msg = f"Error in stationarity endpoint: {str(e)}\n{traceback.format_exc()}"
        print(error_msg)
        # Return error response without crashing
        return jsonify({
            'error': str(e),
            'message': 'Failed to compute stationarity test'
        }), 500

@app.route('/api/stats')
def get_stats():
    """API endpoint to get statistics"""
    try:
        stats = {
            'mean': float(df_ts.mean()),
            'median': float(df_ts.median()),
            'std': float(df_ts.std()),
            'min': float(df_ts.min()),
            'max': float(df_ts.max()),
            'total_records': int(len(df_ts))
        }
        return jsonify(stats)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
