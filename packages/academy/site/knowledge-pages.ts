// Original revision aids linked to historical unit IDs, not certified 2027 coverage.
export const chapterPages=[
  {
    "id": "chapter-mathematics-01",
    "unitId": "jm26-mathematics-01",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/sets-relations-functions/",
    "title": "Sets, relations and functions",
    "summary": "Understand membership, set operations, equivalence and functions.",
    "formulas": [
      {
        "title": "Finite union",
        "expression": "n(A ∪ B) = n(A) + n(B) − n(A ∩ B)",
        "condition": "Subtract shared members once."
      },
      {
        "title": "Power set",
        "expression": "|P(A)| = 2ⁿ",
        "condition": "A finite set has n elements."
      },
      {
        "title": "Composition",
        "expression": "(g ∘ f)(x) = g(f(x))",
        "condition": "The image of f must lie in the domain of g."
      }
    ]
  },
  {
    "id": "chapter-mathematics-02",
    "unitId": "jm26-mathematics-02",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/complex-numbers-quadratics/",
    "title": "Complex numbers and quadratics",
    "summary": "Connect algebra to the Argand plane and root relationships.",
    "formulas": [
      {
        "title": "Modulus",
        "expression": "|a + ib| = √(a² + b²)",
        "condition": "Real a and b; modulus is nonnegative."
      },
      {
        "title": "Discriminant",
        "expression": "D = b² − 4ac",
        "condition": "Real coefficients, a nonzero."
      },
      {
        "title": "Root relationships",
        "expression": "α + β = −b/a; αβ = c/a",
        "condition": "For ax² + bx + c = 0."
      }
    ]
  },
  {
    "id": "chapter-mathematics-03",
    "unitId": "jm26-mathematics-03",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/matrices-determinants/",
    "title": "Matrices and determinants",
    "summary": "Reason about matrix products, determinants and linear systems.",
    "formulas": [
      {
        "title": "Product entry",
        "expression": "(AB)ᵢⱼ = Σₖ aᵢₖbₖⱼ",
        "condition": "Inner dimensions must agree."
      },
      {
        "title": "Second-order determinant",
        "expression": "det A = ad − bc",
        "condition": "For A = [[a,b],[c,d]]."
      },
      {
        "title": "Inverse",
        "expression": "A⁻¹ = adj(A)/det A",
        "condition": "Only if det A is nonzero."
      }
    ]
  },
  {
    "id": "chapter-physics-01",
    "unitId": "jm26-physics-01",
    "subject": "physics",
    "path": "/jee-main/physics/units-measurements/",
    "title": "Units and measurements",
    "summary": "Use consistent units, measurement precision and dimensional reasoning.",
    "formulas": [
      {
        "title": "Relative error",
        "expression": "|measured − reference| / |reference|",
        "condition": "Reference must be nonzero; multiply by 100 for percent."
      },
      {
        "title": "Dimensional formula",
        "expression": "[F] = M L T⁻²",
        "condition": "From force = mass × acceleration."
      },
      {
        "title": "Screw gauge resolution",
        "expression": "Least count = pitch / divisions",
        "condition": "For the ideal instrument model."
      }
    ]
  },
  {
    "id": "chapter-physics-02",
    "unitId": "jm26-physics-02",
    "subject": "physics",
    "path": "/jee-main/physics/kinematics/",
    "title": "Kinematics",
    "summary": "Analyse motion, graphs and vectors.",
    "formulas": [
      {
        "title": "Constant acceleration",
        "expression": "v = u + at; s = ut + at²/2",
        "condition": "Constant signed acceleration."
      },
      {
        "title": "Velocity-position relation",
        "expression": "v² = u² + 2as",
        "condition": "Constant acceleration; sign requires separate reasoning."
      },
      {
        "title": "Projectile components",
        "expression": "x = uₓt; y = uᵧt − gt²/2",
        "condition": "Origin at launch; negligible air resistance and uniform downward g."
      }
    ]
  },
  {
    "id": "chapter-physics-03",
    "unitId": "jm26-physics-03",
    "subject": "physics",
    "path": "/jee-main/physics/laws-of-motion/",
    "title": "Laws of motion",
    "summary": "Isolate bodies, resolve forces and apply dynamics.",
    "formulas": [
      {
        "title": "Net force",
        "expression": "ΣF = ma",
        "condition": "Inertial frame, constant mass."
      },
      {
        "title": "Static friction",
        "expression": "|fₛ| ≤ μₛN",
        "condition": "Actual friction adjusts up to the limit."
      },
      {
        "title": "Impulse",
        "expression": "J = Δp",
        "condition": "Vector change in momentum."
      },
      {
        "title": "Radial acceleration",
        "expression": "aᵣ = v²/r",
        "condition": "Directed inward in circular motion."
      }
    ]
  },
  {
    "id": "chapter-chemistry-01",
    "unitId": "jm26-chemistry-01",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/basic-concepts/",
    "title": "Basic concepts of chemistry",
    "summary": "Relate amount, mass and balanced equations.",
    "formulas": [
      {
        "title": "Amount of substance",
        "expression": "n = m/M",
        "condition": "Compatible mass units."
      },
      {
        "title": "Mass percentage",
        "expression": "100 × element mass / total mass",
        "condition": "Same sample basis."
      },
      {
        "title": "Reaction extent",
        "expression": "min(nᵢ/νᵢ)",
        "condition": "For reactants in a single reaction assumed to go to completion."
      }
    ]
  },
  {
    "id": "chapter-chemistry-02",
    "unitId": "jm26-chemistry-02",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/atomic-structure/",
    "title": "Atomic structure",
    "summary": "Connect energy levels, wave models and electronic configurations.",
    "formulas": [
      {
        "title": "Hydrogen-like energy",
        "expression": "Eₙ ≈ −13.6 Z²/n² eV",
        "condition": "One-electron Bohr model."
      },
      {
        "title": "Matter wavelength",
        "expression": "λ = h/p",
        "condition": "Nonzero momentum magnitude p."
      },
      {
        "title": "Shell capacity",
        "expression": "2n² electrons",
        "condition": "Maximum under the orbital model."
      }
    ]
  },
  {
    "id": "chapter-chemistry-03",
    "unitId": "jm26-chemistry-03",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/chemical-bonding/",
    "title": "Chemical bonding",
    "summary": "Predict Lewis structures, geometry, polarity and bond order.",
    "formulas": [
      {
        "title": "Formal charge",
        "expression": "V − N − B/2",
        "condition": "V valence electrons, N nonbonding electrons, B bonding electrons."
      },
      {
        "title": "MO bond order",
        "expression": "(N bonding − N antibonding)/2",
        "condition": "Molecular orbital occupancy model."
      },
      {
        "title": "Molecular polarity",
        "expression": "Approximate vector sum of bond dipoles",
        "condition": "Qualitative model using molecular geometry; other electron-density contributions can affect the actual molecular dipole."
      }
    ]
  },
  {
    "id": "chapter-mathematics-04",
    "unitId": "jm26-mathematics-04",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/permutations-combinations/",
    "title": "Permutations and combinations",
    "summary": "Count arrangements and selections under restrictions.",
    "formulas": [
      {
        "title": "Ordered selection",
        "expression": "nPr = n!/(n−r)!",
        "condition": "Distinct objects, without replacement; integers 0 ≤ r ≤ n."
      },
      {
        "title": "Unordered selection",
        "expression": "nCr = n!/[r!(n−r)!]",
        "condition": "Distinct objects, without replacement; integers 0 ≤ r ≤ n."
      },
      {
        "title": "Circular arrangement",
        "expression": "(n−1)!",
        "condition": "Distinct objects; rotations equivalent, reflections distinct."
      }
    ]
  },
  {
    "id": "chapter-physics-04",
    "unitId": "jm26-physics-04",
    "subject": "physics",
    "path": "/jee-main/physics/work-energy-power/",
    "title": "Work, energy and power",
    "summary": "Connect force, displacement, energy and collisions.",
    "formulas": [
      {
        "title": "Work",
        "expression": "W = ∫F·dr",
        "condition": "Line integral over the path."
      },
      {
        "title": "Work-energy theorem",
        "expression": "Wnet = ΔK",
        "condition": "Constant-mass particle."
      },
      {
        "title": "Spring energy",
        "expression": "U = kx²/2",
        "condition": "Ideal Hooke-law spring."
      },
      {
        "title": "Power",
        "expression": "P = F·v",
        "condition": "Instantaneous mechanical power."
      }
    ]
  },
  {
    "id": "chapter-chemistry-04",
    "unitId": "jm26-chemistry-04",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/chemical-thermodynamics/",
    "title": "Chemical thermodynamics",
    "summary": "Apply the first law, enthalpy cycles and Gibbs energy.",
    "formulas": [
      {
        "title": "First law",
        "expression": "ΔU = q + w",
        "condition": "Chemistry convention: work on system positive."
      },
      {
        "title": "Enthalpy",
        "expression": "H = U + PV",
        "condition": "At constant pressure with only PV work, ΔH = qp."
      },
      {
        "title": "Gibbs energy",
        "expression": "ΔG = ΔH − TΔS",
        "condition": "Constant temperature; consistent units."
      }
    ]
  },
  {
    "id": "chapter-mathematics-05",
    "unitId": "jm26-mathematics-05",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/binomial-theorem/",
    "title": "Binomial theorem",
    "summary": "Use finite expansions, coefficients and constant terms.",
    "formulas": [
      {
        "title": "General term",
        "expression": "Tᵣ₊₁ = C(n,r)aⁿ⁻ʳbʳ",
        "condition": "Integer n nonnegative; r=0,…,n."
      },
      {
        "title": "Coefficient sum",
        "expression": "Σ C(n,r)=2ⁿ",
        "condition": "Evaluate (1+x)ⁿ at x=1."
      }
    ]
  },
  {
    "id": "chapter-physics-05",
    "unitId": "jm26-physics-05",
    "subject": "physics",
    "path": "/jee-main/physics/rotational-motion/",
    "title": "Rotational motion",
    "summary": "Connect mass distribution, torque and angular motion.",
    "formulas": [
      {
        "title": "Centre of mass",
        "expression": "rCM = Σmᵢrᵢ / Σmᵢ",
        "condition": "Mass-weighted position."
      },
      {
        "title": "Torque",
        "expression": "τ = r × F",
        "condition": "About specified origin."
      },
      {
        "title": "Parallel axis",
        "expression": "I = ICM + Md²",
        "condition": "Parallel axis through centre of mass as reference."
      },
      {
        "title": "Rotational energy",
        "expression": "K = Iω²/2",
        "condition": "Fixed-axis rigid rotation."
      }
    ]
  },
  {
    "id": "chapter-chemistry-05",
    "unitId": "jm26-chemistry-05",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/solutions/",
    "title": "Solutions",
    "summary": "Concentration, vapour pressure and colligative effects.",
    "formulas": [
      {
        "title": "Molality",
        "expression": "m = nsolute / kg solvent",
        "condition": "Not solution mass."
      },
      {
        "title": "Raoult's law",
        "expression": "pᵢ = xᵢpᵢ°",
        "condition": "Ideal solution."
      },
      {
        "title": "Freezing depression",
        "expression": "ΔTf = iKfm",
        "condition": "Dilute solution approximation."
      },
      {
        "title": "Osmotic pressure",
        "expression": "π = iCRT",
        "condition": "Dilute ideal approximation, absolute temperature."
      }
    ]
  },
  {
    "id": "chapter-mathematics-06",
    "unitId": "jm26-mathematics-06",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/sequences-series/",
    "title": "Sequences and series",
    "summary": "Arithmetic and geometric progressions, finite sums and means.",
    "formulas": [
      {
        "title": "AP term",
        "expression": "aₙ = a+(n−1)d",
        "condition": "Constant difference."
      },
      {
        "title": "AP sum",
        "expression": "Sₙ = n[2a+(n−1)d]/2",
        "condition": "n positive integer."
      },
      {
        "title": "GP sum",
        "expression": "Sₙ = a(1−rⁿ)/(1−r)",
        "condition": "r not equal to 1."
      },
      {
        "title": "Infinite GP",
        "expression": "S∞ = a/(1−r)",
        "condition": "Magnitude of r below 1."
      }
    ]
  },
  {
    "id": "chapter-physics-06",
    "unitId": "jm26-physics-06",
    "subject": "physics",
    "path": "/jee-main/physics/gravitation/",
    "title": "Gravitation",
    "summary": "Gravitational fields, energy, escape and orbits.",
    "formulas": [
      {
        "title": "Field",
        "expression": "g = GM/r²",
        "condition": "Magnitude outside a spherically symmetric mass; direction is inward."
      },
      {
        "title": "Potential energy",
        "expression": "U = −GMm/r",
        "condition": "Zero at infinity."
      },
      {
        "title": "Escape speed",
        "expression": "v = √(2GM/r)",
        "condition": "Ideal isolated spherical body."
      },
      {
        "title": "Circular period",
        "expression": "T² = 4π²r³/(GM)",
        "condition": "Dominant central mass."
      }
    ]
  },
  {
    "id": "chapter-chemistry-06",
    "unitId": "jm26-chemistry-06",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/equilibrium/",
    "title": "Chemical and ionic equilibrium",
    "summary": "Dynamic equilibrium, acid-base reactions and solubility.",
    "formulas": [
      {
        "title": "Reaction direction",
        "expression": "Q below K: forward; Q above K: reverse; Q = K: equilibrium",
        "condition": "Same expression and temperature."
      },
      {
        "title": "pH",
        "expression": "pH = −log₁₀(aH⁺)",
        "condition": "Activity approximated by concentration in dilute ideal cases."
      },
      {
        "title": "Buffer",
        "expression": "pH = pKa + log₁₀([A⁻]/[HA])",
        "condition": "Dilute buffer approximation."
      },
      {
        "title": "Solubility product",
        "expression": "Ksp = product of ion activities",
        "condition": "Powers follow stoichiometry."
      }
    ]
  },
  {
    "id": "chapter-mathematics-07",
    "unitId": "jm26-mathematics-07",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/limits-differentiation/",
    "title": "Limits, continuity and differentiation",
    "summary": "Interpret function graphs, limits and rates of change.",
    "formulas": [
      {
        "title": "Derivative",
        "expression": "f′(x) = lim [f(x+h)−f(x)]/h as h→0",
        "condition": "Finite two-sided limit."
      },
      {
        "title": "Chain rule",
        "expression": "(f∘g)′(x)=f′(g(x))g′(x)",
        "condition": "Differentiable functions."
      },
      {
        "title": "Product rule",
        "expression": "(uv)′=u′v+uv′",
        "condition": "Differentiable factors."
      }
    ]
  },
  {
    "id": "chapter-physics-07",
    "unitId": "jm26-physics-07",
    "subject": "physics",
    "path": "/jee-main/physics/materials-fluids-thermal/",
    "title": "Materials, fluids and thermal properties",
    "summary": "Elasticity, ideal flow, interfaces and heat.",
    "formulas": [
      {
        "title": "Young's modulus",
        "expression": "Y = (F/A)/(ΔL/L)",
        "condition": "Linear elastic response."
      },
      {
        "title": "Hydrostatic pressure",
        "expression": "Δp=ρgh",
        "condition": "Stationary constant-density fluid."
      },
      {
        "title": "Continuity",
        "expression": "A₁v₁=A₂v₂",
        "condition": "Steady incompressible flow."
      },
      {
        "title": "Heat",
        "expression": "Q=mcΔT",
        "condition": "Constant specific heat, no phase change."
      }
    ]
  },
  {
    "id": "chapter-chemistry-07",
    "unitId": "jm26-chemistry-07",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/redox-electrochemistry/",
    "title": "Redox and electrochemistry",
    "summary": "Electron accounting, cell potentials and conductivity.",
    "formulas": [
      {
        "title": "Standard cell potential",
        "expression": "E°cell=E°cathode−E°anode",
        "condition": "Both electrode potentials are reduction potentials."
      },
      {
        "title": "Nernst equation",
        "expression": "E=E°−(RT/nF) ln Q",
        "condition": "Reaction quotient for the written reaction."
      },
      {
        "title": "Molar conductivity",
        "expression": "Λm=κ/c",
        "condition": "Consistent SI concentration."
      },
      {
        "title": "Electron amount",
        "expression": "n(e⁻)=It/F",
        "condition": "Constant current."
      }
    ]
  },
  {
    "id": "chapter-mathematics-08",
    "unitId": "jm26-mathematics-08",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/integral-calculus/",
    "title": "Integral calculus",
    "summary": "Antiderivatives, integration techniques, definite integrals and areas.",
    "formulas": [
      {
        "title": "Power rule",
        "expression": "∫xⁿ dx = xⁿ⁺¹/(n+1)+C",
        "condition": "n differs from −1; domain appropriate."
      },
      {
        "title": "Integration by parts",
        "expression": "∫u dv = uv−∫v du",
        "condition": "Differentiable u and v."
      },
      {
        "title": "Definite integral",
        "expression": "∫ₐᵇ f(x) dx = F(b)−F(a)",
        "condition": "Continuous f and antiderivative F."
      },
      {
        "title": "Area between curves",
        "expression": "A=∫ₐᵇ [upper(x)−lower(x)] dx",
        "condition": "Split where curve order changes."
      }
    ]
  },
  {
    "id": "chapter-physics-08",
    "unitId": "jm26-physics-08",
    "subject": "physics",
    "path": "/jee-main/physics/thermodynamics/",
    "title": "Thermodynamics",
    "summary": "Thermal equilibrium, heat and work, gas processes and heat engines.",
    "formulas": [
      {
        "title": "First law",
        "expression": "ΔU=Q−W",
        "condition": "Closed system, negligible bulk kinetic/potential energy changes; work by system positive."
      },
      {
        "title": "Pressure-volume work",
        "expression": "W=∫p dV",
        "condition": "Reversible pressure-volume work by the system; p is system pressure."
      },
      {
        "title": "Reversible adiabatic relation",
        "expression": "pVᵞ=constant",
        "condition": "Ideal gas, constant heat capacities."
      },
      {
        "title": "Reversible engine efficiency",
        "expression": "η=1−TC/TH",
        "condition": "Absolute reservoir temperatures."
      }
    ]
  },
  {
    "id": "chapter-chemistry-08",
    "unitId": "jm26-chemistry-08",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/chemical-kinetics/",
    "title": "Chemical kinetics",
    "summary": "Reaction rates, integrated laws and temperature dependence.",
    "formulas": [
      {
        "title": "Rate law",
        "expression": "r=k[A]ᵐ[B]ⁿ",
        "condition": "Orders determined experimentally."
      },
      {
        "title": "Zero-order law",
        "expression": "[A]t=[A]₀−kt",
        "condition": "Simple zero-order disappearance, before depletion; constant rate coefficient."
      },
      {
        "title": "First-order half-life",
        "expression": "t½=ln2/k",
        "condition": "Simple first-order disappearance."
      },
      {
        "title": "Arrhenius equation",
        "expression": "k=A exp(−Ea/(RT))",
        "condition": "Approximate constant A and Ea over interval."
      }
    ]
  },
  {
    "id": "chapter-mathematics-09",
    "unitId": "jm26-mathematics-09",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/differential-equations/",
    "title": "Differential equations",
    "summary": "Classify equations and solve separable, linear and ratio-form first-order equations.",
    "formulas": [
      {
        "title": "Separable equation",
        "expression": "dy/h(y)=g(x) dx",
        "condition": "Check constant solutions before division."
      },
      {
        "title": "Linear integrating factor",
        "expression": "μ=exp(∫P(x) dx)",
        "condition": "For y′+P(x)y=Q(x)."
      },
      {
        "title": "Linear solution",
        "expression": "μy=∫μQ dx+C",
        "condition": "On an interval where coefficients are continuous."
      }
    ]
  },
  {
    "id": "chapter-physics-09",
    "unitId": "jm26-physics-09",
    "subject": "physics",
    "path": "/jee-main/physics/kinetic-theory/",
    "title": "Kinetic theory of gases",
    "summary": "Ideal gas law, molecular speed and heat capacities.",
    "formulas": [
      {
        "title": "Ideal gas law",
        "expression": "pV=nRT=NkBT",
        "condition": "Absolute temperature and consistent units."
      },
      {
        "title": "RMS speed",
        "expression": "vrms=√(3RT/M)",
        "condition": "Ideal gas; M in kg/mol for SI."
      },
      {
        "title": "Molecular pressure",
        "expression": "p=ρvrms²/3",
        "condition": "Isotropic molecular motion."
      },
      {
        "title": "Equipartition",
        "expression": "Cv=fR/2; γ=(f+2)/f",
        "condition": "Classical ideal gas with f active quadratic modes."
      }
    ]
  },
  {
    "id": "chapter-chemistry-09",
    "unitId": "jm26-chemistry-09",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/periodic-classification/",
    "title": "Classification and periodicity",
    "summary": "Connect electron configuration to groups, sizes and energetic trends.",
    "formulas": [
      {
        "title": "Isoelectronic comparison",
        "expression": "Higher nuclear charge → generally smaller radius",
        "condition": "Compare species with equal electron count."
      },
      {
        "title": "Ionization enthalpy",
        "expression": "X(g) → X⁺(g)+e⁻",
        "condition": "First removal from gaseous ground-state atom."
      },
      {
        "title": "Electron gain enthalpy",
        "expression": "X(g)+e⁻ → X⁻(g)",
        "condition": "Negative ΔH means exothermic attachment."
      }
    ]
  },
{
    "id": "chapter-mathematics-10",
    "unitId": "jm26-mathematics-10",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/coordinate-geometry/",
    "title": "Coordinate geometry",
    "summary": "Plane coordinates, lines, triangle centres, circles and standard conics.",
    "formulas": [
      {
        "title": "Distance",
        "expression": "d=√[(x₂−x₁)²+(y₂−y₁)²]",
        "condition": "Cartesian coordinates."
      },
      {
        "title": "Internal division",
        "expression": "R=(nP+mQ)/(m+n)",
        "condition": "PR:RQ=m:n with m,n positive."
      },
      {
        "title": "Point-to-line distance",
        "expression": "d=|Ax₀+By₀+C|/√(A²+B²)",
        "condition": "A and B not both zero."
      },
      {
        "title": "Circle",
        "expression": "(x−h)²+(y−k)²=r²",
        "condition": "Positive radius."
      },
      {
        "title": "Conic foci",
        "expression": "c²=a²−b² (ellipse); c²=a²+b² (hyperbola)",
        "condition": "Standard horizontal forms; ellipse a>b."
      }
    ]
  },
  {
    "id": "chapter-physics-10",
    "unitId": "jm26-physics-10",
    "subject": "physics",
    "path": "/jee-main/physics/oscillations-waves/",
    "title": "Oscillations and waves",
    "summary": "Restoring motion, energy, travelling waves and ideal resonance.",
    "formulas": [
      {
        "title": "SHM acceleration",
        "expression": "a=−ω²x",
        "condition": "Displacement from equilibrium."
      },
      {
        "title": "Spring period",
        "expression": "T=2π√(m/k)",
        "condition": "Ideal undamped mass-spring system."
      },
      {
        "title": "Oscillator energy",
        "expression": "E=kA²/2; K=k(A²−x²)/2",
        "condition": "Ideal conservative spring oscillator."
      },
      {
        "title": "Wave speed",
        "expression": "v=fλ",
        "condition": "Travelling periodic wave."
      },
      {
        "title": "Resonance",
        "expression": "fₙ=nv/(2L); closed-open fₙ=nv/(4L)",
        "condition": "Fixed string/open-open pipe: positive integers; closed-open pipe: odd positive integers."
      },
      {
        "title": "Beat frequency",
        "expression": "fbeat=|f₁−f₂|",
        "condition": "Two nearby frequencies."
      }
    ]
  },
  {
    "id": "chapter-chemistry-10",
    "unitId": "jm26-chemistry-10",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/p-block-elements/",
    "title": "P-block elements",
    "summary": "Configurations, general periodic trends and first-member differences.",
    "formulas": [
      {
        "title": "Outer configuration",
        "expression": "ns²np¹ to ns²np⁶",
        "condition": "Groups 13–18; helium is 1s²."
      },
      {
        "title": "Oxidation state balance",
        "expression": "Σ oxidation numbers=overall charge",
        "condition": "Sum includes atom multiplicity."
      },
      {
        "title": "Inert-pair trend",
        "expression": "Relative stability of lower state often increases down heavier groups",
        "condition": "Depends on element, ligand and conditions."
      },
      {
        "title": "First-element differences",
        "expression": "Compact 2p orbitals; small size; high charge density",
        "condition": "Explanations depend on the property."
      }
    ]
  },

  {
    "id": "chapter-mathematics-11",
    "unitId": "jm26-mathematics-11",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/three-dimensional-geometry/",
    "title": "Three-dimensional geometry",
    "summary": "Spatial coordinates, direction ratios, lines and shortest separation.",
    "formulas": [
      {
        "title": "Space distance",
        "expression": "d=√[(Δx)²+(Δy)²+(Δz)²]",
        "condition": "Cartesian coordinates."
      },
      {
        "title": "Internal division",
        "expression": "R=(nP+mQ)/(m+n)",
        "condition": "PR:RQ=m:n, m,n positive."
      },
      {
        "title": "Spatial line",
        "expression": "r=a+tb",
        "condition": "Nonzero direction vector b."
      },
      {
        "title": "Angle between lines",
        "expression": "cos θ=|b·d|/(|b||d|)",
        "condition": "Smaller (nonobtuse) angle between unoriented lines, including perpendicular lines."
      },
      {
        "title": "Skew line distance",
        "expression": "D=|(c−a)·(b×d)|/|b×d|",
        "condition": "Nonparallel directions."
      }
    ]
  },
  {
    "id": "chapter-physics-11",
    "unitId": "jm26-physics-11",
    "subject": "physics",
    "path": "/jee-main/physics/electrostatics/",
    "title": "Electrostatics",
    "summary": "Coulomb interactions, electric fields, flux, potential and capacitors.",
    "formulas": [
      {
        "title": "Coulomb force",
        "expression": "F=k|q₁q₂|/r²",
        "condition": "Point charges in vacuum."
      },
      {
        "title": "Gauss's law",
        "expression": "ΦE=Qenclosed/ε₀",
        "condition": "Net outward electric flux through a closed surface in vacuum."
      },
      {
        "title": "Point charge potential",
        "expression": "V=kq/r",
        "condition": "Zero potential at infinity."
      },
      {
        "title": "Potential energy change",
        "expression": "ΔU=qΔV",
        "condition": "Work by field = −ΔU."
      },
      {
        "title": "Parallel plate capacitor",
        "expression": "C=εA/d",
        "condition": "Uniform dielectric, negligible fringing."
      },
      {
        "title": "Stored energy",
        "expression": "U=CV²/2=Q²/(2C)",
        "condition": "Linear capacitor."
      }
    ]
  },
  {
    "id": "chapter-chemistry-11",
    "unitId": "jm26-chemistry-11",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/d-f-block-elements/",
    "title": "D- and F-block elements",
    "summary": "Transition-metal configurations, magnetism, redox and inner-transition trends.",
    "formulas": [
      {
        "title": "Spin-only magnetic moment",
        "expression": "μ=√[n(n+2)] BM",
        "condition": "n unpaired electrons; neglect orbital contributions."
      },
      {
        "title": "Acidic permanganate reduction",
        "expression": "MnO₄⁻+8H⁺+5e⁻→Mn²⁺+4H₂O",
        "condition": "Acidic medium, product Mn²⁺."
      },
      {
        "title": "Acidic dichromate reduction",
        "expression": "Cr₂O₇²⁻+14H⁺+6e⁻→2Cr³⁺+7H₂O",
        "condition": "Acidic medium."
      },
      {
        "title": "Lanthanoid contraction",
        "expression": "Comparable Ln³⁺ radii generally decrease across the series",
        "condition": "Imperfect 4f shielding; compare like oxidation state."
      }
    ]
  },

  {
    "id": "chapter-mathematics-12",
    "unitId": "jm26-mathematics-12",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/vector-algebra/",
    "title": "Vector algebra",
    "summary": "Vector components, scalar products, projections, vector products and area.",
    "formulas": [
      {
        "title": "Vector magnitude",
        "expression": "|a|=√(ax²+ay²+az²)",
        "condition": "Orthonormal Cartesian coordinates."
      },
      {
        "title": "Unit vector",
        "expression": "â=a/|a|",
        "condition": "Nonzero a."
      },
      {
        "title": "Scalar product",
        "expression": "a·b=|a||b|cos θ",
        "condition": "Nonzero vectors."
      },
      {
        "title": "Scalar projection",
        "expression": "a·b/|b|",
        "condition": "Nonzero b; signed."
      },
      {
        "title": "Vector product area",
        "expression": "A=|a×b|; triangle A=|a×b|/2",
        "condition": "Adjacent sides from common vertex."
      }
    ]
  },
  {
    "id": "chapter-physics-12",
    "unitId": "jm26-physics-12",
    "subject": "physics",
    "path": "/jee-main/physics/current-electricity/",
    "title": "Current electricity",
    "summary": "Current, resistance, Kirchhoff laws, resistor networks, electrical power and cells.",
    "formulas": [
      {
        "title": "Current",
        "expression": "I=dQ/dt; |I|=neAvd",
        "condition": "Uniform carriers; n is number density, e is charge magnitude and vd is drift speed."
      },
      {
        "title": "Resistance",
        "expression": "R=ρL/A; V=IR",
        "condition": "Uniform wire; ohmic conditions."
      },
      {
        "title": "Series and parallel",
        "expression": "Rs=ΣRᵢ; 1/Rp=Σ1/Rᵢ",
        "condition": "Ideal positive resistors."
      },
      {
        "title": "Kirchhoff laws",
        "expression": "ΣI=0; ΣΔV=0",
        "condition": "Steady DC and consistent signs."
      },
      {
        "title": "Cell terminal voltage",
        "expression": "V=E−Ir",
        "condition": "Discharging cell."
      },
      {
        "title": "Power",
        "expression": "P=VI=I²R=V²/R",
        "condition": "DC or instantaneous power; last two forms for a positive ohmic resistance."
      }
    ]
  },
  {
    "id": "chapter-chemistry-12",
    "unitId": "jm26-chemistry-12",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/coordination-compounds/",
    "title": "Coordination compounds",
    "summary": "Coordination structures, ligand denticity, nomenclature, isomerism and crystal-field reasoning.",
    "formulas": [
      {
        "title": "Coordination number",
        "expression": "CN=total directly bonded donor atoms",
        "condition": "Count donor sites."
      },
      {
        "title": "Oxidation state",
        "expression": "x+Σ ligand charges=complex charge",
        "condition": "Include multiplicity."
      },
      {
        "title": "Octahedral splitting",
        "expression": "t₂g lower; e_g higher",
        "condition": "Octahedral field Δo."
      },
      {
        "title": "Spin-only moment",
        "expression": "μ=√[n(n+2)] BM",
        "condition": "n unpaired electrons; orbital effects neglected."
      }
    ]
  },

  {
    "id": "chapter-mathematics-13",
    "unitId": "jm26-mathematics-13",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/statistics-probability/",
    "title": "Statistics and probability",
    "summary": "Measures of centre and spread, event probabilities, conditioning and discrete random variables.",
    "formulas": [
      {
        "title": "Weighted mean",
        "expression": "x̄=Σfx/Σf",
        "condition": "Nonnegative frequencies, positive total."
      },
      {
        "title": "Population variance",
        "expression": "σ²=Σfx²/Σf−x̄²",
        "condition": "Population frequency distribution."
      },
      {
        "title": "Union probability",
        "expression": "P(A∪B)=P(A)+P(B)−P(A∩B)",
        "condition": "Any two events."
      },
      {
        "title": "Conditional probability",
        "expression": "P(A|B)=P(A∩B)/P(B)",
        "condition": "P(B) positive."
      },
      {
        "title": "Bayes' rule",
        "expression": "P(A|B)=P(B|A)P(A)/P(B)",
        "condition": "P(A), P(B) positive."
      },
      {
        "title": "Expectation",
        "expression": "E(X)=Σxp(x)",
        "condition": "Discrete variable; finite expectation."
      }
    ]
  },
  {
    "id": "chapter-physics-13",
    "unitId": "jm26-physics-13",
    "subject": "physics",
    "path": "/jee-main/physics/magnetic-effects-current-magnetism/",
    "title": "Magnetic effects of current and magnetism",
    "summary": "Fields of steady currents, Lorentz force, magnetic materials and meter conversion.",
    "formulas": [
      {
        "title": "Long wire field",
        "expression": "B=μ₀I/(2πr)",
        "condition": "Ideal long straight wire in vacuum."
      },
      {
        "title": "Circular coil field",
        "expression": "B=μ₀NI/(2R)",
        "condition": "Centre of N-turn circular coil."
      },
      {
        "title": "Magnetic force",
        "expression": "F=q(v×B)",
        "condition": "Moving charge."
      },
      {
        "title": "Circular radius",
        "expression": "r=mv/(|q|B)",
        "condition": "Nonrelativistic perpendicular motion in uniform field."
      },
      {
        "title": "Current loop torque",
        "expression": "τ=NIAB sin θ",
        "condition": "θ between loop normal and field."
      },
      {
        "title": "Meter conversion",
        "expression": "S=IgG/(I−Ig); R=V/Ig−G",
        "condition": "Shunt for ammeter, series for voltmeter."
      }
    ]
  },
  {
    "id": "chapter-chemistry-13",
    "unitId": "jm26-chemistry-13",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/organic-purification-characterisation/",
    "title": "Purification and characterisation of organic compounds",
    "summary": "Separation by physical properties and interpretation of elemental analysis.",
    "formulas": [
      {
        "title": "Carbon from carbon dioxide",
        "expression": "m(C)=m(CO₂)×12/44",
        "condition": "Complete combustion; approximate molar masses."
      },
      {
        "title": "Hydrogen from water",
        "expression": "m(H)=m(H₂O)×2/18",
        "condition": "Complete combustion."
      },
      {
        "title": "Element mass percentage",
        "expression": "%E=100m(E)/m(sample)",
        "condition": "Consistent mass units."
      },
      {
        "title": "Oxygen by difference",
        "expression": "%O=100−%C−%H",
        "condition": "Only if compound contains exclusively C,H,O."
      }
    ]
  },

  {
    "id": "chapter-mathematics-14",
    "unitId": "jm26-mathematics-14",
    "subject": "mathematics",
    "path": "/jee-main/mathematics/trigonometry/",
    "title": "Trigonometry",
    "summary": "Trigonometric functions, identities, periodicity and inverse principal values.",
    "formulas": [
      {
        "title": "Unit circle",
        "expression": "sin²θ+cos²θ=1",
        "condition": "Real θ."
      },
      {
        "title": "Tangent",
        "expression": "tan θ=sin θ/cos θ",
        "condition": "cos θ nonzero."
      },
      {
        "title": "Sine addition",
        "expression": "sin(A+B)=sin A cos B+cos A sin B",
        "condition": "Real angles."
      },
      {
        "title": "Cosine addition",
        "expression": "cos(A+B)=cos A cos B−sin A sin B",
        "condition": "Real angles."
      },
      {
        "title": "Double angle",
        "expression": "cos 2θ=1−2sin²θ",
        "condition": "Real θ."
      },
      {
        "title": "Principal inverse ranges",
        "expression": "arcsin: [−π/2,π/2]; arccos: [0,π]; arctan: (−π/2,π/2)",
        "condition": "Real-valued inverse functions."
      }
    ]
  },
  {
    "id": "chapter-physics-14",
    "unitId": "jm26-physics-14",
    "subject": "physics",
    "path": "/jee-main/physics/electromagnetic-induction-alternating-current/",
    "title": "Electromagnetic induction and alternating current",
    "summary": "Flux, induced emf, series RLC circuits, resonance, average power and transformers.",
    "formulas": [
      {
        "title": "Magnetic flux",
        "expression": "Φ=BA cos θ",
        "condition": "Uniform field, planar loop; θ to area normal."
      },
      {
        "title": "Faraday law",
        "expression": "ε=−N dΦ/dt",
        "condition": "Identical flux linkage per turn."
      },
      {
        "title": "Sinusoidal RMS",
        "expression": "Vrms=Vm/√2",
        "condition": "Sinusoidal waveform."
      },
      {
        "title": "Series RLC impedance",
        "expression": "Z=√[R²+(ωL−1/(ωC))²]",
        "condition": "Steady sinusoidal series RLC."
      },
      {
        "title": "Resonance",
        "expression": "ω₀=1/√(LC)",
        "condition": "Ideal series RLC with positive R."
      },
      {
        "title": "Average power",
        "expression": "P=Vrms Irms cos φ",
        "condition": "Sinusoidal steady state."
      },
      {
        "title": "Ideal transformer",
        "expression": "Vs/Vp=Ns/Np; Ip/Is=Ns/Np",
        "condition": "Lossless ideal transformer under AC."
      }
    ]
  },
  {
    "id": "chapter-chemistry-14",
    "unitId": "jm26-chemistry-14",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/general-organic-chemistry/",
    "title": "General organic chemistry",
    "summary": "Functional groups, nomenclature, isomerism, electronic effects and fundamental reaction types.",
    "formulas": [
      {
        "title": "Organic nomenclature",
        "expression": "Parent + substituent locants + principal suffix",
        "condition": "Apply the relevant IUPAC priority rules."
      },
      {
        "title": "Alkene E/Z criterion",
        "expression": "Two different substituents on each double-bond carbon",
        "condition": "For the stated alkene stereoisomerism."
      },
      {
        "title": "Resonance",
        "expression": "Same nuclei/connectivity; differing electron arrangements",
        "condition": "Valid contributors to a delocalised structure."
      },
      {
        "title": "Reaction classes",
        "expression": "Substitution / addition / elimination / rearrangement",
        "condition": "Classify net connectivity change."
      }
    ]
  },

  {
    "id": "chapter-physics-15",
    "unitId": "jm26-physics-15",
    "subject": "physics",
    "path": "/jee-main/physics/electromagnetic-waves/",
    "title": "Electromagnetic waves",
    "summary": "Electromagnetic spectrum, wave propagation, photon energy and displacement current.",
    "formulas": [
      {
        "title": "Vacuum wave speed",
        "expression": "c=fλ",
        "condition": "Vacuum electromagnetic wave."
      },
      {
        "title": "Photon energy",
        "expression": "E=hf=hc/λ",
        "condition": "Vacuum wavelength."
      },
      {
        "title": "Plane wave field ratio",
        "expression": "E₀=cB₀",
        "condition": "Ideal plane wave in vacuum."
      },
      {
        "title": "Displacement current",
        "expression": "Id=ε₀ dΦE/dt",
        "condition": "Electric flux in vacuum."
      }
    ]
  },
  {
    "id": "chapter-chemistry-15",
    "unitId": "jm26-chemistry-15",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/hydrocarbons/",
    "title": "Hydrocarbons",
    "summary": "Alkane conformations, representative addition to unsaturated hydrocarbons and aromatic substitution.",
    "formulas": [
      {
        "title": "Acyclic alkane",
        "expression": "CₙH₂ₙ₊₂",
        "condition": "Saturated acyclic hydrocarbons."
      },
      {
        "title": "Acyclic monoalkene",
        "expression": "CₙH₂ₙ",
        "condition": "One C=C, no rings."
      },
      {
        "title": "Acyclic monoalkyne",
        "expression": "CₙH₂ₙ₋₂",
        "condition": "One C≡C, no rings or other multiple bonds."
      },
      {
        "title": "Hückel aromaticity",
        "expression": "4n+2 π electrons",
        "condition": "Planar cyclic fully conjugated system; nonnegative integer n."
      },
      {
        "title": "Ethane conformations",
        "expression": "Staggered 60°; eclipsed 0°",
        "condition": "Nearest front–rear C–H dihedral angle."
      }
    ]
  },

  {
    "id": "chapter-physics-16",
    "unitId": "jm26-physics-16",
    "subject": "physics",
    "path": "/jee-main/physics/ray-wave-optics/",
    "title": "Ray optics and wave optics",
    "summary": "Reflection, refraction, lenses, optical instruments, interference, diffraction and polarization.",
    "formulas": [
      {
        "title": "Snell law",
        "expression": "n₁ sin i=n₂ sin r",
        "condition": "Angles from normal."
      },
      {
        "title": "Critical angle",
        "expression": "sin ic=n₂/n₁",
        "condition": "From higher to lower index."
      },
      {
        "title": "Thin lens",
        "expression": "1/f=1/v−1/u; m=v/u",
        "condition": "Cartesian convention; incident light left to right."
      },
      {
        "title": "Spherical mirror",
        "expression": "1/f=1/v+1/u; m=−v/u",
        "condition": "Cartesian convention."
      },
      {
        "title": "Telescope angular magnification",
        "expression": "|M|=fo/fe",
        "condition": "Normal adjustment."
      },
      {
        "title": "Double slit",
        "expression": "β=λD/d",
        "condition": "Coherent sources; small angles."
      },
      {
        "title": "Single slit central width",
        "expression": "w≈2λD/a",
        "condition": "Fraunhofer small-angle screen approximation."
      },
      {
        "title": "Malus law",
        "expression": "I=I₀ cos²θ",
        "condition": "Linearly polarized incident light."
      },
      {
        "title": "Brewster condition",
        "expression": "tan iB=n₂/n₁",
        "condition": "Transparent nonmagnetic dielectric interface."
      }
    ]
  },
  {
    "id": "chapter-chemistry-16",
    "unitId": "jm26-chemistry-16",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/halogen-containing-organic-compounds/",
    "title": "Halogen-containing organic compounds",
    "summary": "Carbon–halogen bonding, haloalkanes, haloarenes and nucleophilic substitution mechanisms.",
    "formulas": [
      {
        "title": "Simple SN1 rate",
        "expression": "rate=k[substrate]",
        "condition": "Rate-determining unimolecular ionisation."
      },
      {
        "title": "Simple SN2 rate",
        "expression": "rate=k[substrate][nucleophile]",
        "condition": "Concerted bimolecular substitution."
      },
      {
        "title": "SN2 stereochemistry",
        "expression": "Backside attack; inversion",
        "condition": "At reacting stereocentre under simple SN2."
      },
      {
        "title": "Aryl halide bonding",
        "expression": "Conjugation; partial C–X double-bond character",
        "condition": "Halogen directly bonded to aromatic carbon."
      }
    ]
  },

  {
    "id": "chapter-physics-17",
    "unitId": "jm26-physics-17",
    "subject": "physics",
    "path": "/jee-main/physics/dual-nature-matter-radiation/",
    "title": "Dual nature of matter and radiation",
    "summary": "Photoelectric energy balance, threshold frequency, stopping potential and de Broglie matter waves.",
    "formulas": [
      {
        "title": "Photon energy",
        "expression": "E=hf",
        "condition": "Single photon."
      },
      {
        "title": "Threshold frequency",
        "expression": "f₀=φ/h",
        "condition": "Single-photon photoelectric model."
      },
      {
        "title": "Photoelectric equation",
        "expression": "Kmax=hf−φ=eVs",
        "condition": "Emission possible; Vs is stopping-potential magnitude."
      },
      {
        "title": "de Broglie wavelength",
        "expression": "λ=h/p",
        "condition": "Momentum magnitude p is nonzero."
      },
      {
        "title": "Nonrelativistic matter wave",
        "expression": "λ=h/√(2mK)",
        "condition": "Nonrelativistic motion with strictly positive kinetic energy K."
      },
      {
        "title": "Accelerated charged particle",
        "expression": "λ=h/√(2mqV)",
        "condition": "From rest, nonrelativistic, q and V are energy-gain magnitudes."
      }
    ]
  },
  {
    "id": "chapter-chemistry-17",
    "unitId": "jm26-chemistry-17",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/oxygen-containing-organic-compounds/",
    "title": "Oxygen-containing organic compounds",
    "summary": "Alcohols, phenols, ethers, aldehydes, ketones and carboxylic acids.",
    "formulas": [
      {
        "title": "Alcohol and ether connectivity",
        "expression": "R–OH; R–O–R′",
        "condition": "Alcohol OH attached to saturated carbon."
      },
      {
        "title": "Phenol connectivity",
        "expression": "Ar–OH",
        "condition": "OH directly bonded to aromatic ring."
      },
      {
        "title": "Carbonyl reduction",
        "expression": "R–CHO → R–CH₂OH; R–CO–R′ → R–CH(OH)–R′",
        "condition": "Representative reduction without skeleton change."
      },
      {
        "title": "Carboxylate formation",
        "expression": "R–COOH ⇌ R–COO⁻ + H⁺",
        "condition": "Proton dissociation; solvent effects apply."
      },
      {
        "title": "Acidity scale",
        "expression": "pKa=−log₁₀Ka",
        "condition": "Compare in the same solvent and conditions."
      }
    ]
  },

  {
    "id": "chapter-physics-18",
    "unitId": "jm26-physics-18",
    "subject": "physics",
    "path": "/jee-main/physics/atoms-and-nuclei/",
    "title": "Atoms and nuclei",
    "summary": "Rutherford scattering, hydrogen spectra, mass defect, nuclear binding and nuclear size.",
    "formulas": [
      {
        "title": "Bohr energy",
        "expression": "En=−13.6 Z²/n² eV",
        "condition": "Hydrogen-like one-electron ion; approximate."
      },
      {
        "title": "Emission energy",
        "expression": "hf=Ei−Ef",
        "condition": "Transition from higher to lower energy."
      },
      {
        "title": "Hydrogen spectrum",
        "expression": "1/λ=RH(1/nf²−1/ni²)",
        "condition": "Hydrogen emission; ni greater than nf."
      },
      {
        "title": "Mass defect",
        "expression": "Δm=Zmp+Nmn−Mnucleus",
        "condition": "Consistent bare nuclear masses."
      },
      {
        "title": "Binding energy",
        "expression": "B=Δmc²; 1 u c²≈931.5 MeV",
        "condition": "Mass defect in consistent units."
      },
      {
        "title": "Binding per nucleon",
        "expression": "B/A",
        "condition": "A is mass number."
      },
      {
        "title": "Nuclear radius",
        "expression": "R≈R₀A^(1/3)",
        "condition": "Approximate model; R₀≈1.2 fm."
      }
    ]
  },
  {
    "id": "chapter-chemistry-18",
    "unitId": "jm26-chemistry-18",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/nitrogen-containing-organic-compounds/",
    "title": "Nitrogen-containing organic compounds",
    "summary": "Amine classes, nitrogen lone-pair basicity and aromatic diazonium transformations.",
    "formulas": [
      {
        "title": "Amine classification",
        "expression": "RNH₂; R₂NH; R₃N",
        "condition": "Primary, secondary and tertiary respectively."
      },
      {
        "title": "Amine protonation",
        "expression": "RNH₂+H⁺ ⇌ RNH₃⁺",
        "condition": "Representative primary amine; medium affects equilibrium."
      },
      {
        "title": "Aromatic diazonium",
        "expression": "Ar–N₂⁺",
        "condition": "Arenediazonium ion."
      },
      {
        "title": "Azo linkage",
        "expression": "Ar–N=N–Ar′",
        "condition": "Representative aromatic azo compound."
      }
    ]
  },

  {
    "id": "chapter-physics-19",
    "unitId": "jm26-physics-19",
    "subject": "physics",
    "path": "/jee-main/physics/electronic-devices-semiconductors/",
    "title": "Electronic devices and semiconductors",
    "summary": "Semiconductor junctions, rectification, optical devices, Zener regulation and digital logic.",
    "formulas": [
      {
        "title": "Forward diode bias",
        "expression": "p potential higher than n potential",
        "condition": "Conventional p–n diode."
      },
      {
        "title": "Rectifier pulse frequency",
        "expression": "half-wave f; full-wave 2f",
        "condition": "Ideal sinusoidal input of frequency f."
      },
      {
        "title": "LED and photodiode",
        "expression": "Electrical to optical; optical to electrical",
        "condition": "Representative device functions."
      },
      {
        "title": "Zener regulation",
        "expression": "Vout≈Vz",
        "condition": "Rated breakdown operation with current limiting."
      },
      {
        "title": "AND and OR",
        "expression": "AND=1 only when both 1; OR=1 if either 1",
        "condition": "Two-input positive logic."
      },
      {
        "title": "NAND and NOR",
        "expression": "NOT(AND); NOT(OR)",
        "condition": "Two-input positive logic."
      }
    ]
  },
  {
    "id": "chapter-chemistry-19",
    "unitId": "jm26-chemistry-19",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/biomolecules/",
    "title": "Biomolecules",
    "summary": "Carbohydrates, peptide structure, nucleic acid composition and vitamin and hormone classification.",
    "formulas": [
      {
        "title": "Glucose and fructose",
        "expression": "C₆H₁₂O₆",
        "condition": "Different connectivity; open-chain aldose and ketose."
      },
      {
        "title": "Sucrose hydrolysis",
        "expression": "sucrose + water → glucose + fructose",
        "condition": "Complete hydrolysis."
      },
      {
        "title": "Peptide linkage",
        "expression": "–CO–NH–",
        "condition": "Adjacent amino acid residues."
      },
      {
        "title": "Linear peptide bonds",
        "expression": "n−1",
        "condition": "One unbranched peptide of n residues."
      },
      {
        "title": "DNA base pairing",
        "expression": "A=T; G=C",
        "condition": "Base counts in a conventional complete duplex."
      },
      {
        "title": "Vitamin solubility",
        "expression": "A,D,E,K fat-soluble; B,C water-soluble",
        "condition": "General classification, not medical advice."
      }
    ]
  },

  {
    "id": "chapter-physics-20",
    "unitId": "jm26-physics-20",
    "subject": "physics",
    "path": "/jee-main/physics/experimental-skills/",
    "title": "Experimental skills",
    "summary": "Instrument readings, mechanics, fluid, thermal, sound, circuit, optics and electronics observations.",
    "formulas": [
      {
        "title": "Zero correction",
        "expression": "corrected=observed−signed zero error",
        "condition": "Calipers and screw gauge."
      },
      {
        "title": "Pendulum relation",
        "expression": "T²≈4π²L/g",
        "condition": "Small amplitude."
      },
      {
        "title": "Capillary rise",
        "expression": "h=2γ cosθ/(ρgr)",
        "condition": "Narrow circular capillary at equilibrium."
      },
      {
        "title": "Stokes terminal speed",
        "expression": "v=2r²(ρs−ρf)g/(9η)",
        "condition": "Small sphere, low Reynolds number, negligible wall effects."
      },
      {
        "title": "Calorimetry",
        "expression": "Q=mcΔT",
        "condition": "No phase change; constant specific heat."
      },
      {
        "title": "Resonance tube",
        "expression": "v=2fΔL",
        "condition": "Consecutive resonances, constant end correction."
      },
      {
        "title": "Metre bridge",
        "expression": "X/R=l/(100−l)",
        "condition": "Uniform wire, unknown in left gap; l in cm."
      },
      {
        "title": "Real lens image",
        "expression": "f=UV/(U+V)",
        "condition": "Positive distance magnitudes for real object and image."
      },
      {
        "title": "Prism minimum deviation",
        "expression": "n=sin[(A+δm)/2]/sin(A/2)",
        "condition": "Prism in air at minimum deviation."
      }
    ]
  },
  {
    "id": "chapter-chemistry-20",
    "unitId": "jm26-chemistry-20",
    "subject": "chemistry",
    "path": "/jee-main/chemistry/practical-chemistry/",
    "title": "Principles related to practical chemistry",
    "summary": "Interpretation of supplied qualitative tests, yield, titration, salt equilibrium, calorimetry and kinetics data.",
    "formulas": [
      {
        "title": "Percentage yield",
        "expression": "100×actual/theoretical",
        "condition": "Actual pure intended product mass; positive theoretical yield; consistent mass units."
      },
      {
        "title": "Titration equivalence",
        "expression": "CA VA/a=CB VB/b",
        "condition": "Balanced reaction aA+bB; volumes in consistent units."
      },
      {
        "title": "Ionic product",
        "expression": "Q=[M⁺][X⁻]",
        "condition": "Hypothetical 1:1 salt; free ion activities approximated by concentrations."
      },
      {
        "title": "Precipitation criterion",
        "expression": "Q exceeds Ksp",
        "condition": "Specified temperature and model."
      },
      {
        "title": "Calorimetry",
        "expression": "qreaction=−(mcΔT+CcalΔT)",
        "condition": "Insulated constant-pressure model."
      },
      {
        "title": "Molar reaction enthalpy",
        "expression": "ΔH=qreaction/nreaction",
        "condition": "Amount defined by reaction stoichiometry."
      },
      {
        "title": "Average disappearance rate",
        "expression": "−ΔC/Δt",
        "condition": "For reactant concentration over measured interval."
      }
    ]
  }

] as const;
export const subjectPages=[{id:'subject-mathematics',subject:'mathematics',path:'/jee-main/mathematics/',title:'JEE Main Mathematics'},{id:'subject-physics',subject:'physics',path:'/jee-main/physics/',title:'JEE Main Physics'},{id:'subject-chemistry',subject:'chemistry',path:'/jee-main/chemistry/',title:'JEE Main Chemistry'}] as const;
export const examSourceLinks=[{title:'Official JEE Main website',url:'https://jeemain.nta.nic.in/'},{title:'Official notices and documents',url:'https://jeemain.nta.nic.in/documents/'},{title:'2027 syllabus listing',url:'https://jeemain.nta.nic.in/document/syllabus-2027/'}] as const;
