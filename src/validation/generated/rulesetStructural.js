// GENERATED FILE. Do not edit. Run `npm run generate:validator` after changing config/ruleset.schema.json.
/* eslint-disable */
// @ts-nocheck
"use strict";
export const validate = validate20;
export default validate20;
const schema31 = {"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://g495.example/ruleset.schema.json","title":"G495 rule set (structural layer)","description":"Structural validation for rule-set files. Cross-references, ordering and sums are checked by the semantic validator in src/validation/configValidator.ts.","type":"object","additionalProperties":false,"required":["schemaVersion","ruleSetVersion","status","approvedBy","approvedOn","inputSchemaVersion","description","score","riskBands","highRisk","missingData","rules"],"properties":{"schemaVersion":{"type":"string"},"ruleSetVersion":{"type":"string","pattern":"^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$"},"status":{"enum":["illustrative","draft","signed_off"]},"approvedBy":{"type":["string","null"]},"approvedOn":{"type":["string","null"]},"inputSchemaVersion":{"type":"string"},"description":{"type":"string"},"score":{"type":"object","additionalProperties":false,"required":["direction","min","max","aggregation"],"properties":{"direction":{"const":"higher_is_more_risk"},"min":{"type":"integer"},"max":{"type":"integer"},"aggregation":{"const":"sum_of_matched_weights"}}},"riskBands":{"type":"array","minItems":1,"items":{"type":"object","additionalProperties":false,"required":["id","label","min","meaning"],"properties":{"id":{"type":"string"},"label":{"type":"string"},"min":{"type":"integer"},"meaning":{"type":"string"}}}},"highRisk":{"type":"object","additionalProperties":false,"required":["scoreAtOrAbove","triggerRuleIds"],"properties":{"scoreAtOrAbove":{"type":"integer"},"triggerRuleIds":{"type":"array","items":{"type":"string"}}}},"missingData":{"type":"object","additionalProperties":false,"required":["optionalField"],"properties":{"optionalField":{"const":"unavailable"}}},"rules":{"type":"array","minItems":1,"items":{"type":"object","additionalProperties":false,"required":["id","name","field","operator","value","weight","explanation","enabled"],"properties":{"id":{"type":"string"},"name":{"type":"string"},"field":{"type":"string"},"operator":{"type":"string"},"value":{"anyOf":[{"type":"number"},{"type":"string"},{"type":"array","items":{"type":"string"}},{"type":"object","additionalProperties":false,"required":["min","max"],"properties":{"min":{"type":"number"},"max":{"type":"number"}}}]},"weight":{"type":"number"},"explanation":{"type":"string"},"enabled":{"type":"boolean"}}}}}};
const func1 = Object.prototype.hasOwnProperty;
const pattern4 = new RegExp("^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$", "u");

function validate20(data, {instancePath="", parentData, parentDataProperty, rootData=data, dynamicAnchors={}}={}){
/*# sourceURL="https://g495.example/ruleset.schema.json" */;
let vErrors = null;
let errors = 0;
const evaluated0 = validate20.evaluated;
if(evaluated0.dynamicProps){
evaluated0.props = undefined;
}
if(evaluated0.dynamicItems){
evaluated0.items = undefined;
}
if(data && typeof data == "object" && !Array.isArray(data)){
if(data.schemaVersion === undefined){
const err0 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "schemaVersion"},message:"must have required property '"+"schemaVersion"+"'"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
if(data.ruleSetVersion === undefined){
const err1 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "ruleSetVersion"},message:"must have required property '"+"ruleSetVersion"+"'"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
if(data.status === undefined){
const err2 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "status"},message:"must have required property '"+"status"+"'"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
}
if(data.approvedBy === undefined){
const err3 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "approvedBy"},message:"must have required property '"+"approvedBy"+"'"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
if(data.approvedOn === undefined){
const err4 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "approvedOn"},message:"must have required property '"+"approvedOn"+"'"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
if(data.inputSchemaVersion === undefined){
const err5 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "inputSchemaVersion"},message:"must have required property '"+"inputSchemaVersion"+"'"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
}
if(data.description === undefined){
const err6 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "description"},message:"must have required property '"+"description"+"'"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
if(data.score === undefined){
const err7 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "score"},message:"must have required property '"+"score"+"'"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
if(data.riskBands === undefined){
const err8 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "riskBands"},message:"must have required property '"+"riskBands"+"'"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
}
if(data.highRisk === undefined){
const err9 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "highRisk"},message:"must have required property '"+"highRisk"+"'"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
if(data.missingData === undefined){
const err10 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "missingData"},message:"must have required property '"+"missingData"+"'"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
if(data.rules === undefined){
const err11 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "rules"},message:"must have required property '"+"rules"+"'"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
}
for(const key0 in data){
if(!(func1.call(schema31.properties, key0))){
const err12 = {instancePath,schemaPath:"#/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key0},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
}
}
if(data.schemaVersion !== undefined){
if(typeof data.schemaVersion !== "string"){
const err13 = {instancePath:instancePath+"/schemaVersion",schemaPath:"#/properties/schemaVersion/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
}
if(data.ruleSetVersion !== undefined){
let data1 = data.ruleSetVersion;
if(typeof data1 === "string"){
if(!pattern4.test(data1)){
const err14 = {instancePath:instancePath+"/ruleSetVersion",schemaPath:"#/properties/ruleSetVersion/pattern",keyword:"pattern",params:{pattern: "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$"},message:"must match pattern \""+"^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$"+"\""};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
}
}
else {
const err15 = {instancePath:instancePath+"/ruleSetVersion",schemaPath:"#/properties/ruleSetVersion/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
}
if(data.status !== undefined){
let data2 = data.status;
if(!(((data2 === "illustrative") || (data2 === "draft")) || (data2 === "signed_off"))){
const err16 = {instancePath:instancePath+"/status",schemaPath:"#/properties/status/enum",keyword:"enum",params:{allowedValues: schema31.properties.status.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
}
if(data.approvedBy !== undefined){
let data3 = data.approvedBy;
if((typeof data3 !== "string") && (data3 !== null)){
const err17 = {instancePath:instancePath+"/approvedBy",schemaPath:"#/properties/approvedBy/type",keyword:"type",params:{type: schema31.properties.approvedBy.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
}
}
if(data.approvedOn !== undefined){
let data4 = data.approvedOn;
if((typeof data4 !== "string") && (data4 !== null)){
const err18 = {instancePath:instancePath+"/approvedOn",schemaPath:"#/properties/approvedOn/type",keyword:"type",params:{type: schema31.properties.approvedOn.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err18];
}
else {
vErrors.push(err18);
}
errors++;
}
}
if(data.inputSchemaVersion !== undefined){
if(typeof data.inputSchemaVersion !== "string"){
const err19 = {instancePath:instancePath+"/inputSchemaVersion",schemaPath:"#/properties/inputSchemaVersion/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err19];
}
else {
vErrors.push(err19);
}
errors++;
}
}
if(data.description !== undefined){
if(typeof data.description !== "string"){
const err20 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err20];
}
else {
vErrors.push(err20);
}
errors++;
}
}
if(data.score !== undefined){
let data7 = data.score;
if(data7 && typeof data7 == "object" && !Array.isArray(data7)){
if(data7.direction === undefined){
const err21 = {instancePath:instancePath+"/score",schemaPath:"#/properties/score/required",keyword:"required",params:{missingProperty: "direction"},message:"must have required property '"+"direction"+"'"};
if(vErrors === null){
vErrors = [err21];
}
else {
vErrors.push(err21);
}
errors++;
}
if(data7.min === undefined){
const err22 = {instancePath:instancePath+"/score",schemaPath:"#/properties/score/required",keyword:"required",params:{missingProperty: "min"},message:"must have required property '"+"min"+"'"};
if(vErrors === null){
vErrors = [err22];
}
else {
vErrors.push(err22);
}
errors++;
}
if(data7.max === undefined){
const err23 = {instancePath:instancePath+"/score",schemaPath:"#/properties/score/required",keyword:"required",params:{missingProperty: "max"},message:"must have required property '"+"max"+"'"};
if(vErrors === null){
vErrors = [err23];
}
else {
vErrors.push(err23);
}
errors++;
}
if(data7.aggregation === undefined){
const err24 = {instancePath:instancePath+"/score",schemaPath:"#/properties/score/required",keyword:"required",params:{missingProperty: "aggregation"},message:"must have required property '"+"aggregation"+"'"};
if(vErrors === null){
vErrors = [err24];
}
else {
vErrors.push(err24);
}
errors++;
}
for(const key1 in data7){
if(!((((key1 === "direction") || (key1 === "min")) || (key1 === "max")) || (key1 === "aggregation"))){
const err25 = {instancePath:instancePath+"/score",schemaPath:"#/properties/score/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key1},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err25];
}
else {
vErrors.push(err25);
}
errors++;
}
}
if(data7.direction !== undefined){
if("higher_is_more_risk" !== data7.direction){
const err26 = {instancePath:instancePath+"/score/direction",schemaPath:"#/properties/score/properties/direction/const",keyword:"const",params:{allowedValue: "higher_is_more_risk"},message:"must be equal to constant"};
if(vErrors === null){
vErrors = [err26];
}
else {
vErrors.push(err26);
}
errors++;
}
}
if(data7.min !== undefined){
let data9 = data7.min;
if(!(((typeof data9 == "number") && (!(data9 % 1) && !isNaN(data9))) && (isFinite(data9)))){
const err27 = {instancePath:instancePath+"/score/min",schemaPath:"#/properties/score/properties/min/type",keyword:"type",params:{type: "integer"},message:"must be integer"};
if(vErrors === null){
vErrors = [err27];
}
else {
vErrors.push(err27);
}
errors++;
}
}
if(data7.max !== undefined){
let data10 = data7.max;
if(!(((typeof data10 == "number") && (!(data10 % 1) && !isNaN(data10))) && (isFinite(data10)))){
const err28 = {instancePath:instancePath+"/score/max",schemaPath:"#/properties/score/properties/max/type",keyword:"type",params:{type: "integer"},message:"must be integer"};
if(vErrors === null){
vErrors = [err28];
}
else {
vErrors.push(err28);
}
errors++;
}
}
if(data7.aggregation !== undefined){
if("sum_of_matched_weights" !== data7.aggregation){
const err29 = {instancePath:instancePath+"/score/aggregation",schemaPath:"#/properties/score/properties/aggregation/const",keyword:"const",params:{allowedValue: "sum_of_matched_weights"},message:"must be equal to constant"};
if(vErrors === null){
vErrors = [err29];
}
else {
vErrors.push(err29);
}
errors++;
}
}
}
else {
const err30 = {instancePath:instancePath+"/score",schemaPath:"#/properties/score/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err30];
}
else {
vErrors.push(err30);
}
errors++;
}
}
if(data.riskBands !== undefined){
let data12 = data.riskBands;
if(Array.isArray(data12)){
if(data12.length < 1){
const err31 = {instancePath:instancePath+"/riskBands",schemaPath:"#/properties/riskBands/minItems",keyword:"minItems",params:{limit: 1},message:"must NOT have fewer than 1 items"};
if(vErrors === null){
vErrors = [err31];
}
else {
vErrors.push(err31);
}
errors++;
}
const len0 = data12.length;
for(let i0=0; i0<len0; i0++){
let data13 = data12[i0];
if(data13 && typeof data13 == "object" && !Array.isArray(data13)){
if(data13.id === undefined){
const err32 = {instancePath:instancePath+"/riskBands/" + i0,schemaPath:"#/properties/riskBands/items/required",keyword:"required",params:{missingProperty: "id"},message:"must have required property '"+"id"+"'"};
if(vErrors === null){
vErrors = [err32];
}
else {
vErrors.push(err32);
}
errors++;
}
if(data13.label === undefined){
const err33 = {instancePath:instancePath+"/riskBands/" + i0,schemaPath:"#/properties/riskBands/items/required",keyword:"required",params:{missingProperty: "label"},message:"must have required property '"+"label"+"'"};
if(vErrors === null){
vErrors = [err33];
}
else {
vErrors.push(err33);
}
errors++;
}
if(data13.min === undefined){
const err34 = {instancePath:instancePath+"/riskBands/" + i0,schemaPath:"#/properties/riskBands/items/required",keyword:"required",params:{missingProperty: "min"},message:"must have required property '"+"min"+"'"};
if(vErrors === null){
vErrors = [err34];
}
else {
vErrors.push(err34);
}
errors++;
}
if(data13.meaning === undefined){
const err35 = {instancePath:instancePath+"/riskBands/" + i0,schemaPath:"#/properties/riskBands/items/required",keyword:"required",params:{missingProperty: "meaning"},message:"must have required property '"+"meaning"+"'"};
if(vErrors === null){
vErrors = [err35];
}
else {
vErrors.push(err35);
}
errors++;
}
for(const key2 in data13){
if(!((((key2 === "id") || (key2 === "label")) || (key2 === "min")) || (key2 === "meaning"))){
const err36 = {instancePath:instancePath+"/riskBands/" + i0,schemaPath:"#/properties/riskBands/items/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key2},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err36];
}
else {
vErrors.push(err36);
}
errors++;
}
}
if(data13.id !== undefined){
if(typeof data13.id !== "string"){
const err37 = {instancePath:instancePath+"/riskBands/" + i0+"/id",schemaPath:"#/properties/riskBands/items/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err37];
}
else {
vErrors.push(err37);
}
errors++;
}
}
if(data13.label !== undefined){
if(typeof data13.label !== "string"){
const err38 = {instancePath:instancePath+"/riskBands/" + i0+"/label",schemaPath:"#/properties/riskBands/items/properties/label/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err38];
}
else {
vErrors.push(err38);
}
errors++;
}
}
if(data13.min !== undefined){
let data16 = data13.min;
if(!(((typeof data16 == "number") && (!(data16 % 1) && !isNaN(data16))) && (isFinite(data16)))){
const err39 = {instancePath:instancePath+"/riskBands/" + i0+"/min",schemaPath:"#/properties/riskBands/items/properties/min/type",keyword:"type",params:{type: "integer"},message:"must be integer"};
if(vErrors === null){
vErrors = [err39];
}
else {
vErrors.push(err39);
}
errors++;
}
}
if(data13.meaning !== undefined){
if(typeof data13.meaning !== "string"){
const err40 = {instancePath:instancePath+"/riskBands/" + i0+"/meaning",schemaPath:"#/properties/riskBands/items/properties/meaning/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err40];
}
else {
vErrors.push(err40);
}
errors++;
}
}
}
else {
const err41 = {instancePath:instancePath+"/riskBands/" + i0,schemaPath:"#/properties/riskBands/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err41];
}
else {
vErrors.push(err41);
}
errors++;
}
}
}
else {
const err42 = {instancePath:instancePath+"/riskBands",schemaPath:"#/properties/riskBands/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err42];
}
else {
vErrors.push(err42);
}
errors++;
}
}
if(data.highRisk !== undefined){
let data18 = data.highRisk;
if(data18 && typeof data18 == "object" && !Array.isArray(data18)){
if(data18.scoreAtOrAbove === undefined){
const err43 = {instancePath:instancePath+"/highRisk",schemaPath:"#/properties/highRisk/required",keyword:"required",params:{missingProperty: "scoreAtOrAbove"},message:"must have required property '"+"scoreAtOrAbove"+"'"};
if(vErrors === null){
vErrors = [err43];
}
else {
vErrors.push(err43);
}
errors++;
}
if(data18.triggerRuleIds === undefined){
const err44 = {instancePath:instancePath+"/highRisk",schemaPath:"#/properties/highRisk/required",keyword:"required",params:{missingProperty: "triggerRuleIds"},message:"must have required property '"+"triggerRuleIds"+"'"};
if(vErrors === null){
vErrors = [err44];
}
else {
vErrors.push(err44);
}
errors++;
}
for(const key3 in data18){
if(!((key3 === "scoreAtOrAbove") || (key3 === "triggerRuleIds"))){
const err45 = {instancePath:instancePath+"/highRisk",schemaPath:"#/properties/highRisk/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key3},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err45];
}
else {
vErrors.push(err45);
}
errors++;
}
}
if(data18.scoreAtOrAbove !== undefined){
let data19 = data18.scoreAtOrAbove;
if(!(((typeof data19 == "number") && (!(data19 % 1) && !isNaN(data19))) && (isFinite(data19)))){
const err46 = {instancePath:instancePath+"/highRisk/scoreAtOrAbove",schemaPath:"#/properties/highRisk/properties/scoreAtOrAbove/type",keyword:"type",params:{type: "integer"},message:"must be integer"};
if(vErrors === null){
vErrors = [err46];
}
else {
vErrors.push(err46);
}
errors++;
}
}
if(data18.triggerRuleIds !== undefined){
let data20 = data18.triggerRuleIds;
if(Array.isArray(data20)){
const len1 = data20.length;
for(let i1=0; i1<len1; i1++){
if(typeof data20[i1] !== "string"){
const err47 = {instancePath:instancePath+"/highRisk/triggerRuleIds/" + i1,schemaPath:"#/properties/highRisk/properties/triggerRuleIds/items/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err47];
}
else {
vErrors.push(err47);
}
errors++;
}
}
}
else {
const err48 = {instancePath:instancePath+"/highRisk/triggerRuleIds",schemaPath:"#/properties/highRisk/properties/triggerRuleIds/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err48];
}
else {
vErrors.push(err48);
}
errors++;
}
}
}
else {
const err49 = {instancePath:instancePath+"/highRisk",schemaPath:"#/properties/highRisk/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err49];
}
else {
vErrors.push(err49);
}
errors++;
}
}
if(data.missingData !== undefined){
let data22 = data.missingData;
if(data22 && typeof data22 == "object" && !Array.isArray(data22)){
if(data22.optionalField === undefined){
const err50 = {instancePath:instancePath+"/missingData",schemaPath:"#/properties/missingData/required",keyword:"required",params:{missingProperty: "optionalField"},message:"must have required property '"+"optionalField"+"'"};
if(vErrors === null){
vErrors = [err50];
}
else {
vErrors.push(err50);
}
errors++;
}
for(const key4 in data22){
if(!(key4 === "optionalField")){
const err51 = {instancePath:instancePath+"/missingData",schemaPath:"#/properties/missingData/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key4},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err51];
}
else {
vErrors.push(err51);
}
errors++;
}
}
if(data22.optionalField !== undefined){
if("unavailable" !== data22.optionalField){
const err52 = {instancePath:instancePath+"/missingData/optionalField",schemaPath:"#/properties/missingData/properties/optionalField/const",keyword:"const",params:{allowedValue: "unavailable"},message:"must be equal to constant"};
if(vErrors === null){
vErrors = [err52];
}
else {
vErrors.push(err52);
}
errors++;
}
}
}
else {
const err53 = {instancePath:instancePath+"/missingData",schemaPath:"#/properties/missingData/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err53];
}
else {
vErrors.push(err53);
}
errors++;
}
}
if(data.rules !== undefined){
let data24 = data.rules;
if(Array.isArray(data24)){
if(data24.length < 1){
const err54 = {instancePath:instancePath+"/rules",schemaPath:"#/properties/rules/minItems",keyword:"minItems",params:{limit: 1},message:"must NOT have fewer than 1 items"};
if(vErrors === null){
vErrors = [err54];
}
else {
vErrors.push(err54);
}
errors++;
}
const len2 = data24.length;
for(let i2=0; i2<len2; i2++){
let data25 = data24[i2];
if(data25 && typeof data25 == "object" && !Array.isArray(data25)){
if(data25.id === undefined){
const err55 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "id"},message:"must have required property '"+"id"+"'"};
if(vErrors === null){
vErrors = [err55];
}
else {
vErrors.push(err55);
}
errors++;
}
if(data25.name === undefined){
const err56 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "name"},message:"must have required property '"+"name"+"'"};
if(vErrors === null){
vErrors = [err56];
}
else {
vErrors.push(err56);
}
errors++;
}
if(data25.field === undefined){
const err57 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "field"},message:"must have required property '"+"field"+"'"};
if(vErrors === null){
vErrors = [err57];
}
else {
vErrors.push(err57);
}
errors++;
}
if(data25.operator === undefined){
const err58 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "operator"},message:"must have required property '"+"operator"+"'"};
if(vErrors === null){
vErrors = [err58];
}
else {
vErrors.push(err58);
}
errors++;
}
if(data25.value === undefined){
const err59 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "value"},message:"must have required property '"+"value"+"'"};
if(vErrors === null){
vErrors = [err59];
}
else {
vErrors.push(err59);
}
errors++;
}
if(data25.weight === undefined){
const err60 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "weight"},message:"must have required property '"+"weight"+"'"};
if(vErrors === null){
vErrors = [err60];
}
else {
vErrors.push(err60);
}
errors++;
}
if(data25.explanation === undefined){
const err61 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "explanation"},message:"must have required property '"+"explanation"+"'"};
if(vErrors === null){
vErrors = [err61];
}
else {
vErrors.push(err61);
}
errors++;
}
if(data25.enabled === undefined){
const err62 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/required",keyword:"required",params:{missingProperty: "enabled"},message:"must have required property '"+"enabled"+"'"};
if(vErrors === null){
vErrors = [err62];
}
else {
vErrors.push(err62);
}
errors++;
}
for(const key5 in data25){
if(!((((((((key5 === "id") || (key5 === "name")) || (key5 === "field")) || (key5 === "operator")) || (key5 === "value")) || (key5 === "weight")) || (key5 === "explanation")) || (key5 === "enabled"))){
const err63 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key5},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err63];
}
else {
vErrors.push(err63);
}
errors++;
}
}
if(data25.id !== undefined){
if(typeof data25.id !== "string"){
const err64 = {instancePath:instancePath+"/rules/" + i2+"/id",schemaPath:"#/properties/rules/items/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err64];
}
else {
vErrors.push(err64);
}
errors++;
}
}
if(data25.name !== undefined){
if(typeof data25.name !== "string"){
const err65 = {instancePath:instancePath+"/rules/" + i2+"/name",schemaPath:"#/properties/rules/items/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err65];
}
else {
vErrors.push(err65);
}
errors++;
}
}
if(data25.field !== undefined){
if(typeof data25.field !== "string"){
const err66 = {instancePath:instancePath+"/rules/" + i2+"/field",schemaPath:"#/properties/rules/items/properties/field/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err66];
}
else {
vErrors.push(err66);
}
errors++;
}
}
if(data25.operator !== undefined){
if(typeof data25.operator !== "string"){
const err67 = {instancePath:instancePath+"/rules/" + i2+"/operator",schemaPath:"#/properties/rules/items/properties/operator/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err67];
}
else {
vErrors.push(err67);
}
errors++;
}
}
if(data25.value !== undefined){
let data30 = data25.value;
const _errs64 = errors;
let valid12 = false;
const _errs65 = errors;
if(!((typeof data30 == "number") && (isFinite(data30)))){
const err68 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err68];
}
else {
vErrors.push(err68);
}
errors++;
}
var _valid0 = _errs65 === errors;
valid12 = valid12 || _valid0;
const _errs67 = errors;
if(typeof data30 !== "string"){
const err69 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/1/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err69];
}
else {
vErrors.push(err69);
}
errors++;
}
var _valid0 = _errs67 === errors;
valid12 = valid12 || _valid0;
const _errs69 = errors;
if(Array.isArray(data30)){
const len3 = data30.length;
for(let i3=0; i3<len3; i3++){
if(typeof data30[i3] !== "string"){
const err70 = {instancePath:instancePath+"/rules/" + i2+"/value/" + i3,schemaPath:"#/properties/rules/items/properties/value/anyOf/2/items/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err70];
}
else {
vErrors.push(err70);
}
errors++;
}
}
}
else {
const err71 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/2/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err71];
}
else {
vErrors.push(err71);
}
errors++;
}
var _valid0 = _errs69 === errors;
valid12 = valid12 || _valid0;
const _errs73 = errors;
if(data30 && typeof data30 == "object" && !Array.isArray(data30)){
if(data30.min === undefined){
const err72 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/3/required",keyword:"required",params:{missingProperty: "min"},message:"must have required property '"+"min"+"'"};
if(vErrors === null){
vErrors = [err72];
}
else {
vErrors.push(err72);
}
errors++;
}
if(data30.max === undefined){
const err73 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/3/required",keyword:"required",params:{missingProperty: "max"},message:"must have required property '"+"max"+"'"};
if(vErrors === null){
vErrors = [err73];
}
else {
vErrors.push(err73);
}
errors++;
}
for(const key6 in data30){
if(!((key6 === "min") || (key6 === "max"))){
const err74 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/3/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key6},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err74];
}
else {
vErrors.push(err74);
}
errors++;
}
}
if(data30.min !== undefined){
let data32 = data30.min;
if(!((typeof data32 == "number") && (isFinite(data32)))){
const err75 = {instancePath:instancePath+"/rules/" + i2+"/value/min",schemaPath:"#/properties/rules/items/properties/value/anyOf/3/properties/min/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err75];
}
else {
vErrors.push(err75);
}
errors++;
}
}
if(data30.max !== undefined){
let data33 = data30.max;
if(!((typeof data33 == "number") && (isFinite(data33)))){
const err76 = {instancePath:instancePath+"/rules/" + i2+"/value/max",schemaPath:"#/properties/rules/items/properties/value/anyOf/3/properties/max/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err76];
}
else {
vErrors.push(err76);
}
errors++;
}
}
}
else {
const err77 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf/3/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err77];
}
else {
vErrors.push(err77);
}
errors++;
}
var _valid0 = _errs73 === errors;
valid12 = valid12 || _valid0;
if(!valid12){
const err78 = {instancePath:instancePath+"/rules/" + i2+"/value",schemaPath:"#/properties/rules/items/properties/value/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err78];
}
else {
vErrors.push(err78);
}
errors++;
}
else {
errors = _errs64;
if(vErrors !== null){
if(_errs64){
vErrors.length = _errs64;
}
else {
vErrors = null;
}
}
}
}
if(data25.weight !== undefined){
let data34 = data25.weight;
if(!((typeof data34 == "number") && (isFinite(data34)))){
const err79 = {instancePath:instancePath+"/rules/" + i2+"/weight",schemaPath:"#/properties/rules/items/properties/weight/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err79];
}
else {
vErrors.push(err79);
}
errors++;
}
}
if(data25.explanation !== undefined){
if(typeof data25.explanation !== "string"){
const err80 = {instancePath:instancePath+"/rules/" + i2+"/explanation",schemaPath:"#/properties/rules/items/properties/explanation/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err80];
}
else {
vErrors.push(err80);
}
errors++;
}
}
if(data25.enabled !== undefined){
if(typeof data25.enabled !== "boolean"){
const err81 = {instancePath:instancePath+"/rules/" + i2+"/enabled",schemaPath:"#/properties/rules/items/properties/enabled/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"};
if(vErrors === null){
vErrors = [err81];
}
else {
vErrors.push(err81);
}
errors++;
}
}
}
else {
const err82 = {instancePath:instancePath+"/rules/" + i2,schemaPath:"#/properties/rules/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err82];
}
else {
vErrors.push(err82);
}
errors++;
}
}
}
else {
const err83 = {instancePath:instancePath+"/rules",schemaPath:"#/properties/rules/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err83];
}
else {
vErrors.push(err83);
}
errors++;
}
}
}
else {
const err84 = {instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err84];
}
else {
vErrors.push(err84);
}
errors++;
}
validate20.errors = vErrors;
return errors === 0;
}
validate20.evaluated = {"props":true,"dynamicProps":false,"dynamicItems":false};
