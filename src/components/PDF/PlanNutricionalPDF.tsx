"use client";

import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

// ---------------------------------------------------------------------------
// 1. TIPADO ESTRICTO DE PROPS
// ---------------------------------------------------------------------------
export interface PlanNutricionalPDFProps {
  patientName: string;
  evalDate: string;
  totals: {
    kcal: number;
    prot: number;
    carbs: number;
    fat: number;
  };
  finalPortions: {
    groupName: string;
    portions: number;
  }[];
}

// ---------------------------------------------------------------------------
// 2. ESTILOS PREMIUM (A1 Clínico) - Subconjunto nativo de Yoga (Flexbox)
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    paddingTop: 50,
    paddingBottom: 50,
    paddingHorizontal: 50,
    fontFamily: "Helvetica",
  },
  
  // -- Encabezado (Header) --
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 2,
    borderBottomColor: "#10b981", // Emerald 500
    paddingBottom: 15,
    marginBottom: 35,
  },
  titleBlock: {
    flexDirection: "column",
  },
  headerTitle: {
    fontSize: 22,
    color: "#0f172a", // Slate 900
    fontFamily: "Helvetica-Bold",
  },
  headerSubtitle: {
    fontSize: 10,
    color: "#64748b", // Slate 500
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontFamily: "Helvetica-Bold",
  },
  patientInfoBlock: {
    alignItems: "flex-end",
  },
  patientName: {
    fontSize: 12,
    color: "#334155",
    fontFamily: "Helvetica-Bold",
  },
  evalDate: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 3,
  },

  // -- Sección Título --
  sectionTitle: {
    fontSize: 13,
    color: "#0f172a",
    backgroundColor: "#f8fafc",
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#10b981",
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
  },

  // -- Resumen Biométrico (Métricas) --
  metricsContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9", // Slate 100
    borderRadius: 8,
    padding: 16,
    marginBottom: 35,
  },
  metricBox: {
    flex: 1,
    alignItems: "center",
    borderRightWidth: 1,
    borderRightColor: "#cbd5e1" // Slate 300
  },
  metricBoxNoBorder: {
    flex: 1,
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 9,
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 6,
    fontFamily: "Helvetica-Bold",
  },
  metricValue: {
    fontSize: 16,
    color: "#0f172a",
    fontFamily: "Helvetica-Bold",
  },

  // -- Tabla de Porciones --
  table: {
    width: "100%",
    marginBottom: 30,
  },
  tableHeaderRow: {
    flexDirection: "row",
    borderBottomWidth: 2,
    borderBottomColor: "#94a3b8",
    paddingBottom: 6,
    marginBottom: 10,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingVertical: 10,
    alignItems: "center",
  },
  colGroup: {
    width: "70%",
    paddingLeft: 4,
  },
  colPortion: {
    width: "30%",
    textAlign: "center",
  },
  thText: {
    fontSize: 10,
    color: "#475569",
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
  },
  rowItemText: {
    fontSize: 12,
    color: "#334155",
  },
  rowPortionText: {
    fontSize: 12,
    color: "#0f172a",
    fontFamily: "Helvetica-Bold",
  },

  // -- Footer (Pie de Página) --
  footer: {
    position: "absolute",
    bottom: 30,
    left: 50,
    right: 50,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 8,
    color: "#94a3b8",
  }
});

// ---------------------------------------------------------------------------
// 3. COMPONENTE REACT PDF
// ---------------------------------------------------------------------------
export default function PlanNutricionalPDF({
  patientName,
  evalDate,
  totals,
  finalPortions,
}: PlanNutricionalPDFProps) {
  return (
    <Document title={`Plan_Nutricional_${patientName.replace(/\s+/g, '_')}`}>
      <Page size="A4" style={styles.page}>
        
        {/* CABECERA CLÍNICA */}
        <View style={styles.header}>
          <View style={styles.titleBlock}>
            <Text style={styles.headerTitle}>Plan de Intercambio</Text>
            <Text style={styles.headerSubtitle}>Nutrisana Salud Center</Text>
          </View>
          <View style={styles.patientInfoBlock}>
            <Text style={styles.patientName}>{patientName}</Text>
            <Text style={styles.evalDate}>Reporte generado: {evalDate}</Text>
          </View>
        </View>

        {/* RESUMEN BIOMÉTRICO */}
        <View>
          <Text style={styles.sectionTitle}>1. Requerimiento Macronutricional Diario</Text>
          <View style={styles.metricsContainer}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Calorías Totales</Text>
              <Text style={styles.metricValue}>{totals.kcal} kcal</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Proteínas</Text>
              <Text style={styles.metricValue}>{totals.prot}g</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Carbohidratos</Text>
              <Text style={styles.metricValue}>{totals.carbs}g</Text>
            </View>
            <View style={styles.metricBoxNoBorder}>
              <Text style={styles.metricLabel}>Grasas</Text>
              <Text style={styles.metricValue}>{totals.fat}g</Text>
            </View>
          </View>
        </View>

        {/* TABLA DE PORCIONES */}
        <View>
          <Text style={styles.sectionTitle}>2. Distribución de Porciones del MINSA</Text>
          <View style={styles.table}>
            {/* Header de la Tabla */}
            <View style={styles.tableHeaderRow}>
              <View style={styles.colGroup}>
                <Text style={styles.thText}>Grupo de Alimento</Text>
              </View>
              <View style={styles.colPortion}>
                <Text style={styles.thText}>Raciones Diarias</Text>
              </View>
            </View>

            {/* Listado de Porciones que son > 0 */}
            {finalPortions.length > 0 ? (
              finalPortions.map((item, idx) => (
                <View key={idx} style={styles.tableRow}>
                  <View style={styles.colGroup}>
                    <Text style={styles.rowItemText}>{item.groupName}</Text>
                  </View>
                  <View style={styles.colPortion}>
                    <Text style={styles.rowPortionText}>{item.portions.toFixed(1)} px</Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.tableRow}>
                <View style={styles.colGroup}>
                  <Text style={styles.rowItemText}>No se asignaron porciones.</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* NOTA MÉDICA */}
        <View style={{ marginTop: 20 }}>
          <Text style={{ fontSize: 9, color: "#64748b", lineHeight: 1.5, textAlign: "justify" }}>
            *Nota Médica: Las porciones asignadas en este plan han sido calculadas utilizando el método heurístico 
            basado en su composición corporal reciente mediante bioimpedancia. Cada "Ración" corresponde 
            a la lista oficial estándar de intercambios propuesta por el MINSA. Para lograr un apego idóneo, 
            elija variar los ingredientes según sus preferencias pero en la misma porción dentro del mismo grupo.
          </Text>
        </View>

        {/* PIE DE PÁGINA */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>Documento Clínico Estricto - Uso exclusivo de Nutrisana</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }: { pageNumber: number, totalPages: number }) => (
            `Página ${pageNumber} de ${totalPages}`
          )} />
        </View>

      </Page>
    </Document>
  );
}
