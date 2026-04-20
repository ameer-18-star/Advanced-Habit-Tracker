import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { db } from '../../db/database'
import { useAppStore } from '../../store/index'
import {
  parseCSV,
  validateRow,
  rowToHabit,
  downloadTemplateCSV,
} from '../../utils/csvImport'
import { SECTION_LABELS } from '../../utils/constants'

const STATUS = {
  IDLE:       'idle',
  PARSED:     'parsed',
  IMPORTING:  'importing',
  DONE:       'done',
}

function RowPreview({ row, errors, index }) {
  const hasErrors = errors.length > 0

  return (
    <div className={`rounded-xl p-3 border transition-all
      ${hasErrors
        ? 'border-red-800 bg-red-950/20'
        : 'border-slate-800 bg-slate-900/50'
      }`}>
      <div className='flex items-start gap-3'>

        {/* Row number */}
        <span className={`text-xs font-bold w-6 flex-shrink-0
          mt-0.5
          ${hasErrors ? 'text-red-400' : 'text-slate-500'}`}>
          {index + 1}
        </span>

        {/* Status icon */}
        <span className='text-lg flex-shrink-0'>
          {row.icon || '📌'}
        </span>

        {/* Content */}
        <div className='flex-1 min-w-0'>
          <div className='flex items-center gap-2 flex-wrap'>
            <span className='font-medium text-sm text-white'>
              {row.name || '(no name)'}
            </span>
            {!hasErrors && (
              <span className='text-xs bg-green-900/30
                text-green-400 px-2 py-0.5 rounded-full'>
                ✓ Valid
              </span>
            )}
            {hasErrors && (
              <span className='text-xs bg-red-900/30
                text-red-400 px-2 py-0.5 rounded-full'>
                ✗ {errors.length} error{errors.length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Details */}
          {!hasErrors && (
            <div className='flex items-center gap-2 mt-1
              flex-wrap'>
              <span className='text-xs text-slate-400'>
                {SECTION_LABELS[row.section] || row.section}
              </span>
              <span className='text-slate-700'>·</span>
              <span className='text-xs text-slate-400 capitalize'>
                {row.priority}
              </span>
              <span className='text-slate-700'>·</span>
              <span className='text-xs text-slate-400 capitalize'>
                {row.frequency_type?.replace(/_/g, ' ')}
              </span>
              <span className='text-slate-700'>·</span>
              <span className='text-xs text-slate-400 capitalize'>
                {row.evaluation_type?.replace(/_/g, ' ')}
              </span>
              {row.duration_minutes > 0 && (
                <>
                  <span className='text-slate-700'>·</span>
                  <span className='text-xs text-slate-400'>
                    ⏱ {row.duration_minutes}m
                  </span>
                </>
              )}
            </div>
          )}

          {/* Errors */}
          {hasErrors && (
            <ul className='mt-1.5 space-y-0.5'>
              {errors.map((e, i) => (
                <li key={i} className='text-xs text-red-400
                  flex items-start gap-1'>
                  <span className='flex-shrink-0'>•</span>
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CSVImportScreen() {
  const navigate    = useNavigate()
  const { addToast } = useAppStore()
  const fileRef     = useRef(null)

  const [status,      setStatus]      = useState(STATUS.IDLE)
  const [rows,        setRows]        = useState([])
  const [validations, setValidations] = useState([])
  const [fileName,    setFileName]    = useState('')
  const [importCount, setImportCount] = useState(0)
  const [skipInvalid, setSkipInvalid] = useState(true)
  const [dragOver,    setDragOver]    = useState(false)

  const validRows   = rows.filter(
    (_, i) => validations[i]?.length === 0
  )
  const invalidRows = rows.filter(
    (_, i) => validations[i]?.length > 0
  )
  const importableRows = skipInvalid ? validRows : rows

  function handleFile(file) {
    if (!file) return
    if (!file.name.endsWith('.csv')) {
      addToast({
        type:    'error',
        message: 'Please upload a .csv file',
        icon:    '❌',
      })
      return
    }

    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = e => {
      const text = e.target.result
      const { rows: parsed, error } = parseCSV(text)

      if (error) {
        addToast({
          type:    'error',
          message: error,
          icon:    '❌',
        })
        return
      }

      const validated = parsed.map(row => validateRow(row))
      setRows(parsed)
      setValidations(validated)
      setStatus(STATUS.PARSED)
    }
    reader.readAsText(file)
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    handleFile(file)
  }

  async function handleImport() {
    setStatus(STATUS.IMPORTING)
    try {
      const toImport = skipInvalid ? validRows : rows
      const now      = new Date().toISOString()

      await Promise.all(
        toImport.map(row => {
          const habit = rowToHabit(row)
          return db.habits.add({
            ...habit,
            id:         uuidv4(),
            created_at: now,
            updated_at: now,
          })
        })
      )

      setImportCount(toImport.length)
      setStatus(STATUS.DONE)

      addToast({
        type:    'success',
        message: `✅ ${toImport.length} habits imported!`,
        icon:    '✅',
      })
    } catch (err) {
      console.error('Import error:', err)
      addToast({
        type:    'error',
        message: 'Import failed. Please try again.',
        icon:    '❌',
      })
      setStatus(STATUS.PARSED)
    }
  }

  function handleReset() {
    setStatus(STATUS.IDLE)
    setRows([])
    setValidations([])
    setFileName('')
    setImportCount(0)
    if (fileRef.current) fileRef.current.value = ''
  }

  // ── DONE screen ───────────────────────────────────
  if (status === STATUS.DONE) {
    return (
      <div className='space-y-5 max-w-2xl mx-auto'>
        <div className='card text-center py-12 space-y-4'>
          <div className='text-6xl'>🎉</div>
          <h2 className='text-2xl font-bold text-white'>
            Import Complete!
          </h2>
          <p className='text-slate-400'>
            {importCount} habit{importCount > 1 ? 's' : ''} added
            to your tracker
          </p>
          <div className='flex items-center justify-center
            gap-3 pt-2'>
            <button
              onClick={() => navigate('/')}
              className='btn-primary px-6 py-2.5'
            >
              📋 Go to Tracker
            </button>
            <button
              onClick={handleReset}
              className='btn-secondary px-6 py-2.5'
            >
              ⬆️ Import More
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── MAIN screen ───────────────────────────────────
  return (
    <div className='space-y-5 max-w-2xl mx-auto'>

      {/* Header */}
      <div className='flex items-center gap-3'>
        <button
          onClick={() => navigate(-1)}
          className='text-slate-400 hover:text-white
            transition-colors text-lg'
        >
          ←
        </button>
        <div>
          <h1 className='text-2xl font-bold text-white'>
            Import Habits
          </h1>
          <p className='text-slate-400 text-sm mt-0.5'>
            Upload a CSV file to add habits in bulk
          </p>
        </div>
      </div>

      {/* How it works */}
      {status === STATUS.IDLE && (
        <div className='card space-y-3'>
          <p className='text-sm font-bold text-white'>
            How it works
          </p>
          <div className='space-y-2'>
            {[
              {
                step: '1',
                text: 'Download the template CSV below',
              },
              {
                step: '2',
                text: 'Fill it in with your habits in Excel or Google Sheets',
              },
              {
                step: '3',
                text: 'Upload the file — we validate each row before importing',
              },
              {
                step: '4',
                text: 'Confirm the preview and your habits are added instantly',
              },
            ].map(item => (
              <div key={item.step}
                className='flex items-start gap-3'>
                <span className='w-6 h-6 rounded-full
                  bg-indigo-600 text-white text-xs font-bold
                  flex items-center justify-center
                  flex-shrink-0'>
                  {item.step}
                </span>
                <p className='text-sm text-slate-300 pt-0.5'>
                  {item.text}
                </p>
              </div>
            ))}
          </div>

          <button
            onClick={downloadTemplateCSV}
            className='flex items-center gap-2 w-full
              justify-center py-3 bg-slate-800
              hover:bg-slate-700 text-white text-sm
              font-bold rounded-xl transition-colors
              border border-slate-700 mt-2'
          >
            ⬇️ Download Template CSV
          </button>
        </div>
      )}

      {/* Upload area */}
      {status === STATUS.IDLE && (
        <div
          onDrop={handleDrop}
          onDragOver={e => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => fileRef.current?.click()}
          className={`card border-2 border-dashed
            cursor-pointer text-center py-12
            transition-all
            ${dragOver
              ? 'border-indigo-500 bg-indigo-900/10'
              : 'border-slate-700 hover:border-slate-500'
            }`}
        >
          <div className='text-5xl mb-4'>📂</div>
          <p className='text-white font-bold mb-1'>
            Drop your CSV file here
          </p>
          <p className='text-slate-400 text-sm'>
            or click to browse
          </p>
          <p className='text-slate-600 text-xs mt-3'>
            Only .csv files are supported
          </p>
          <input
            ref={fileRef}
            type='file'
            accept='.csv'
            className='hidden'
            onChange={e => handleFile(e.target.files?.[0])}
          />
        </div>
      )}

      {/* Parsed preview */}
      {status === STATUS.PARSED && (
        <>
          {/* Summary bar */}
          <div className='card'>
            <div className='flex items-center justify-between
              flex-wrap gap-3'>
              <div>
                <p className='font-bold text-white'>
                  {fileName}
                </p>
                <p className='text-sm text-slate-400 mt-0.5'>
                  {rows.length} rows found
                </p>
              </div>
              <button
                onClick={handleReset}
                className='text-sm text-slate-400
                  hover:text-white transition-colors'
              >
                ✕ Clear
              </button>
            </div>

            {/* Stats */}
            <div className='grid grid-cols-3 gap-3 mt-4'>
              <div className='bg-slate-800 rounded-xl p-3
                text-center'>
                <p className='text-2xl font-black text-white'>
                  {rows.length}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Total rows
                </p>
              </div>
              <div className='bg-slate-800 rounded-xl p-3
                text-center'>
                <p className='text-2xl font-black text-green-400'>
                  {validRows.length}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Valid
                </p>
              </div>
              <div className='bg-slate-800 rounded-xl p-3
                text-center'>
                <p className={`text-2xl font-black
                  ${invalidRows.length > 0
                    ? 'text-red-400'
                    : 'text-slate-600'
                  }`}>
                  {invalidRows.length}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Errors
                </p>
              </div>
            </div>

            {/* Skip invalid toggle */}
            {invalidRows.length > 0 && (
              <div className='flex items-center justify-between
                mt-4 pt-4 border-t border-slate-800'>
                <div>
                  <p className='text-sm text-white font-medium'>
                    Skip invalid rows
                  </p>
                  <p className='text-xs text-slate-400 mt-0.5'>
                    Import only the {validRows.length} valid rows
                  </p>
                </div>
                <button
                  onClick={() => setSkipInvalid(s => !s)}
                  className={`w-12 h-6 rounded-full
                    transition-all relative
                    ${skipInvalid
                      ? 'bg-indigo-600'
                      : 'bg-slate-700'
                    }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full
                    absolute top-0.5 transition-all
                    ${skipInvalid ? 'left-6' : 'left-0.5'}`}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Row previews */}
          <div className='space-y-2'>
            <p className='text-xs font-bold text-slate-400
              uppercase tracking-wide'>
              Preview — {importableRows.length} habits to import
            </p>
            {rows.map((row, i) => {
              const errs = validations[i] || []
              if (skipInvalid && errs.length > 0) return null
              return (
                <RowPreview
                  key={i}
                  row={row}
                  errors={errs}
                  index={i}
                />
              )
            })}
          </div>

          {/* Import button */}
          <div className='sticky bottom-4'>
            <button
              onClick={handleImport}
              disabled={
                importableRows.length === 0 ||
                status === STATUS.IMPORTING
              }
              className='w-full py-4 bg-indigo-600
                hover:bg-indigo-500 text-white font-bold
                rounded-2xl text-lg transition-colors
                disabled:opacity-50 disabled:cursor-not-allowed
                shadow-2xl shadow-indigo-900/50'
            >
              {status === STATUS.IMPORTING
                ? '⏳ Importing...'
                : `✅ Import ${importableRows.length} Habit${
                    importableRows.length > 1 ? 's' : ''
                  }`
              }
            </button>
          </div>
        </>
      )}

      {/* Column reference */}
      {status === STATUS.IDLE && (
        <div className='card bg-slate-900/50'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide mb-3'>
            Valid column values
          </p>
          <div className='space-y-2 text-xs'>
            {[
              {
                col:    'section',
                values: 'have_to_do, need_to_do, would_do',
              },
              {
                col:    'priority',
                values: 'high, medium, low',
              },
              {
                col:    'frequency_type',
                values: 'daily, weekly, some_days_per_period',
              },
              {
                col:    'evaluation_type',
                values: 'yes_no, numeric, checklist, timer, stopwatch',
              },
              {
                col:    'duration_minutes',
                values: 'any number e.g. 30',
              },
            ].map(item => (
              <div key={item.col}
                className='flex items-start gap-3'>
                <span className='text-slate-300 font-mono
                  w-36 flex-shrink-0'>
                  {item.col}
                </span>
                <span className='text-slate-500'>
                  {item.values}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}