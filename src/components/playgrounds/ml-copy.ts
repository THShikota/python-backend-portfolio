export const labText = (en: boolean) => (pt: string, english: string) => en ? english : pt;
export const graphics = {
  exploration: [
    ['histogram', 'Histograma', 'Histogram'], ['correlation', 'Matriz de correlação', 'Correlation matrix'],
    ['target', 'Correlação com o alvo', 'Target correlation'], ['scatter', 'Dispersão', 'Scatter plot'],
    ['categories', 'Distribuição por categoria', 'Category distribution'], ['features', 'Engenharia de atributos: IMC', 'Feature engineering: BMI'],
  ],
  regression: [
    ['observed', 'Observados versus preditos', 'Observed vs predicted'], ['residual', 'Resíduos versus predições', 'Residuals vs predictions'],
    ['residualHistogram', 'Histograma de resíduos', 'Residual histogram'], ['fit', 'IMC, alvo e reta ajustada', 'BMI, target and fitted line'],
    ['r2', 'Comparação de R²', 'R² comparison'], ['errors', 'Comparação de MAE e RMSE', 'MAE and RMSE comparison'],
    ['folds', 'Validação cruzada', 'Cross-validation'],
  ],
  classification: [
    ['confusion', 'Matriz de confusão', 'Confusion matrix'], ['roc', 'Curva ROC', 'ROC curve'],
    ['pr', 'Curva Precision–Recall', 'Precision–recall curve'], ['distribution', 'Distribuição de probabilidades', 'Probability distribution'],
    ['metrics', 'Comparação de métricas', 'Metric comparison'], ['calibration', 'Curva de calibração', 'Calibration curve'],
  ],
} as const;

export const label = (en: boolean, id: string) => ({
  idade: en ? 'Age (years)' : 'Idade (anos)', peso: en ? 'Weight (kg)' : 'Peso (kg)',
  altura: en ? 'Height (cm)' : 'Altura (cm)', imc: en ? 'BMI (kg/m²)' : 'IMC (kg/m²)',
  genero: en ? 'Synthetic category' : 'Categoria sintética', genero_M: en ? 'Category M (0/1)' : 'Categoria M (0/1)',
  classe: en ? 'Simulated class' : 'Classe simulada', alvo_sintetico: en ? 'Synthetic index' : 'Índice sintético',
  'sem-sinal': en ? 'No signal' : 'Sem sinal', 'com-sinal': en ? 'With signal' : 'Com sinal',
  'linear-multivariada': en ? 'Multivariate regression' : 'Regressão multivariada',
  'linear-imc': en ? 'BMI regression' : 'Regressão por IMC', 'baseline-media': en ? 'Mean baseline' : 'Baseline pela média',
  'dummy-prior': 'DummyClassifier (prior)', 'logistic-regression': 'LogisticRegression',
  accuracy: en ? 'Accuracy' : 'Acurácia', balancedAccuracy: en ? 'Balanced accuracy' : 'Acurácia balanceada',
  precision: en ? 'Precision' : 'Precisão', recall: 'Recall', specificity: en ? 'Specificity' : 'Especificidade', f1: 'F1',
  rocAuc: 'ROC-AUC', averagePrecision: en ? 'Average Precision' : 'Precisão média (AP)', brier: 'Brier Score',
} as Record<string, string>)[id] ?? id;
