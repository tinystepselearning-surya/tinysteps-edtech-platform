import {academicReference} from './academic-pages.ts';
type AnswerPair=readonly [string,string];
const conceptAnswers:Record<string,AnswerPair>={
  "physics-si-units": ["How are SI derived units expressed using base units?","Start from the defining equation and substitute the base units of each quantity. For pressure, force divided by area gives kg m⁻¹ s⁻². The kilogram is the base mass unit; newtons and pascals are named derived units."],
  "chem-matter-classification": ["How do elements, compounds and mixtures differ?","An element contains atoms of one atomic number. A compound contains chemically combined elements in a definite proportion. A mixture has variable composition; its components can often be separated by physical methods."],
  "chem-particle-model": ["How do coefficients and subscripts describe particles?","A coefficient multiplies the entire chemical formula, whereas a subscript specifies the number of atoms of an element within each entity. For example, 3CO₂ represents three carbon atoms and six oxygen atoms across three molecules."],
  "chem-relative-mass": ["How is relative molecular mass calculated?","Multiply each relative atomic mass by the number of its atoms in the molecular formula and add the results. With hydrogen equal to 1 and oxygen equal to 16, H₂O has relative molecular mass 18, a dimensionless quantity."],

  "physics-experiment-dimensions": [
    "How is a zero-corrected instrument reading calculated?",
    "For a direct vernier caliper, least count is one main-scale division minus one vernier-scale division. The observed reading is the main-scale reading immediately before the vernier zero plus the coinciding vernier division number times least count. For a screw gauge, least count is pitch divided by circular-scale divisions; add the main-scale reading and circular-scale contribution. In either case, subtract the signed zero error from the observed reading. Distinguish resolution from measurement accuracy."
  ],
  "physics-experiment-mechanics": [
    "How are mechanics experiments interpreted using measured data?",
    "For a small-amplitude pendulum, T≈2π√(L/g); plotting T² against L gives slope 4π²/g. A damped oscillator loses mechanical energy as amplitude decreases; for a linear spring, energy at a turning point is kA²/2. For a balanced lever the clockwise and anticlockwise moments about the pivot are equal, using perpendicular moment arms. In the linear elastic region, Young's modulus Y=(F/A)/(ΔL/L). These models require their stated approximations and consistent units."
  ],
  "physics-experiment-fluids": [
    "How can surface tension and viscosity be inferred from fluid observations?",
    "For a narrow circular capillary under equilibrium conditions, h=2γ cosθ/(ρgr), neglecting gas density and meniscus-volume corrections. Here γ is surface tension, θ contact angle measured through liquid, ρ density and r tube radius. A small sphere moving at terminal speed through a Newtonian liquid in the low-Reynolds-number Stokes regime obeys v=2r²(ρs−ρf)g/(9η) for a denser sphere settling far from boundaries. Terminal speed means net force is zero, not that drag is absent."
  ],
  "physics-experiment-thermal-sound": [
    "How are specific heat and sound speed estimated from experimental data?",
    "In an ideal insulated calorimetry model, heat lost by hotter components equals heat gained by cooler components, including the calorimeter if its heat capacity is significant. For a temperature change without phase transition, Q=mcΔT. For an ideal closed-open resonance tube, consecutive resonance lengths differ by λ/2 when end correction is unchanged; sound speed is v=fλ. The length difference removes a constant end correction. Measurement uncertainty and heat exchange with the surroundings limit accuracy."
  ],
  "physics-experiment-electric": [
    "How do bridge measurements determine an unknown resistance?",
    "At balance in an ideal Wheatstone bridge the galvanometer current is zero and opposite branch ratios satisfy P/Q=R/S with the usual paired arm labelling. In a uniform metre bridge of length 100 cm, if unknown X is in the left gap and known R in the right gap, X/R=l/(100−l), where l is balance length from the left end. A resistance may also be inferred from the slope of a voltage-versus-current graph for ohmic behaviour. The axes and circuit arrangement determine the correct formula."
  ],
  "physics-experiment-optics": [
    "How is focal length or refractive index inferred from optical measurements?",
    "For a converging thin lens forming a real image, using positive object and image distance magnitudes U and V gives 1/f=1/U+1/V. Thus f=UV/(U+V). In the Cartesian convention the object distance is negative and the equivalent formula is 1/f=1/v−1/u. For a prism of apex angle A in air at minimum deviation δm, refractive index n=sin[(A+δm)/2]/sin(A/2). At minimum deviation the path is symmetric. These formulas assume the specified imaging or prism geometry."
  ],
  "physics-experiment-electronics": [
    "How are components identified from current-voltage measurements?",
    "For an ohmic resistor at constant temperature, the current-voltage graph is a straight line through the origin. A conventional p–n diode has strongly asymmetric current-voltage behaviour: forward current increases substantially as voltage rises, while reverse leakage is small before breakdown. A Zener diode is specified for a rated reverse breakdown region. A capacitor stores charge, with Q=CV in its linear regime; a steady ideal capacitor carries no conduction current once charged. Identification requires considering measurement conditions and possible nonidealities."
  ],
  "chem-practical-organic": [
    "How are organic functional groups inferred from reported test observations?",
    "Qualitative organic tests provide evidence about functional groups or additional elements. For example, reported positive Tollens-type oxidation evidence is consistent with many aldehydes, but other reducing compounds can also respond; a negative result does not uniquely identify a ketone. Reported carbonate effervescence can support the presence of a sufficiently acidic group, such as a carboxylic acid. A combination of independent observations and known sample composition is stronger than a single test. These are interpretation exercises using supplied results, not instructions for conducting chemical tests."
  ],
  "chem-practical-preparation": [
    "How is percentage yield calculated from a reported preparation?",
    "A balanced reaction equation establishes the stoichiometric ratio of reactants and products. Determine the limiting reagent by comparing available moles divided by their stoichiometric coefficients. Theoretical yield follows from the limiting amount and product molar mass. Percentage yield is actual isolated mass divided by theoretical mass times 100, assuming the isolated mass refers to the intended product. Purification can reduce recovered mass while improving purity. A reported yield above 100% suggests issues such as retained solvent, contamination or incorrect assumptions."
  ],
  "chem-practical-titration": [
    "How is unknown concentration obtained from titration data?",
    "At equivalence the amounts of titrant and analyte satisfy the balanced reaction ratio. For aA+bB→products, nA/a=nB/b and n=CV when concentration is in mol L⁻¹ and volume in litres. Use the actual stoichiometric coefficients rather than assuming every reaction has a one-to-one ratio. An indicator endpoint estimates equivalence; it may differ slightly. Repeated concordant measurements help assess precision, but do not eliminate systematic error. All examples use reported data only."
  ],
  "chem-practical-salts": [
    "How do solubility observations support identification of ions?",
    "Qualitative inorganic analysis uses reported observations such as precipitate formation, colour and changes in solubility. The ionic product Q for a sparingly soluble salt can be compared with its solubility product Ksp: precipitation is thermodynamically favoured when Q exceeds Ksp, while an unsaturated solution has Q below Ksp. Complex formation and pH can change free-ion concentrations. A precipitate colour alone is rarely conclusive, so interpret multiple observations within the stated candidate set. This resource does not provide laboratory preparation or reagent-handling procedures."
  ],
  "chem-practical-energetics": [
    "How can reaction enthalpy be estimated from calorimetry observations?",
    "For an insulated constant-pressure calorimetry model, heat gained by the solution and calorimeter equals heat lost by the reacting system. The solution heat is q=mcΔT, and the calorimeter contribution is CcalΔT when its heat capacity is known. Under the model, qreaction=−(qsolution+qcalorimeter). Divide by the amount of reaction defined by the balanced equation to obtain molar reaction enthalpy. Heat exchange, dilution, incomplete reaction and assumed heat capacity can affect experimental estimates."
  ],
  "chem-practical-colloids-kinetics": [
    "How can colloid behaviour and reaction rates be interpreted from supplied observations?",
    "Colloidal dispersions contain dispersed particles in a continuous medium. Light scattering by suitably sized dispersed particles can produce a visible beam path, called the Tyndall effect; this is evidence of scattering, not a universal identity test. Colloid stability depends on particle interactions and medium conditions. For kinetic data, average disappearance rate of a reactant is minus its concentration change divided by elapsed time; for a reaction rate normalised to stoichiometry, divide by the corresponding coefficient. Compare initial rates only when relevant experimental conditions are controlled."
  ]
,

  "physics-semiconductor-diode": [
    "How does a semiconductor diode rectify alternating current?",
    "An intrinsic semiconductor has mobile electrons and holes. Donor doping makes electrons majority carriers in n-type material; acceptor doping makes holes majority carriers in p-type material. Joining the two forms a depletion region and built-in potential. Forward bias reduces the barrier and permits substantial current; reverse bias increases it and generally allows only small leakage before breakdown. A rectifier exploits this asymmetry to produce unidirectional pulsating output from AC. A half-wave rectifier conducts on one half-cycle; a full-wave rectifier uses both half-cycles. A filter can reduce ripple."
  ],
  "physics-semiconductor-devices": [
    "How do common semiconductor devices convert or regulate energy?",
    "An LED emits light through electron-hole recombination in suitable forward-biased junctions. A photodiode detects light through photocurrent generated by absorbed photons, often under reverse bias. A solar cell uses the photovoltaic effect to supply electrical energy from incident light without requiring external reverse bias. A Zener diode can operate in a specified reverse-breakdown region to maintain approximately constant voltage when current is kept within its rated operating range. The surrounding circuit determines safe current and useful output."
  ],
  "physics-logic-gates": [
    "How are outputs of basic logic gates determined?",
    "Digital logic represents two states by 0 and 1. AND outputs 1 only when all inputs are 1; OR outputs 1 when at least one is 1; NOT complements its input. NAND and NOR complement AND and OR respectively. XOR of two inputs outputs 1 exactly when the inputs differ. A truth table enumerates all input combinations and their outputs. NAND and NOR are universal gates: each can implement other Boolean functions through suitable connections."
  ],
  "chem-carbohydrates": [
    "How are common carbohydrates classified by their chemical structure?",
    "Monosaccharides cannot be hydrolysed into simpler carbohydrates; glucose is an aldohexose and fructose is a ketohexose in their open-chain forms. Their cyclic forms are important in solution. Disaccharides contain two monosaccharide residues joined by a glycosidic linkage: sucrose contains glucose and fructose, maltose two glucose residues, and lactose galactose and glucose. Polysaccharides include starch, glycogen and cellulose, whose properties depend on linkage and branching. A reducing sugar can access a suitable reactive carbonyl form; sucrose is nonreducing because both anomeric centres participate in its linkage."
  ],
  "chem-proteins": [
    "How do peptide bonds and folding determine protein structure?",
    "Amino acids contain amino and carboxyl groups; their side chains vary. A peptide bond is an amide linkage, –CO–NH–, connecting amino acid residues. Primary protein structure is the amino acid sequence; secondary structure includes local patterns such as alpha helices and beta sheets, supported by backbone hydrogen bonding. Tertiary structure is the three-dimensional folding of one polypeptide, and quaternary structure concerns association of multiple polypeptides. Denaturation disrupts native structure and function, typically without hydrolysing the peptide backbone."
  ],
  "chem-nucleic-acids": [
    "What are the chemical differences between DNA and RNA?",
    "A nucleotide contains a nitrogenous base, a pentose sugar and phosphate. DNA generally contains deoxyribose and bases adenine, guanine, cytosine and thymine; RNA generally contains ribose and uracil instead of thymine. Nucleotides are joined by phosphodiester linkages. In a conventional DNA duplex, A pairs with T and G with C through hydrogen bonds. DNA stores hereditary information, while RNA has roles in expression, regulation and catalysis. DNA is commonly double-stranded and RNA often single-stranded, but biological exceptions exist."
  ],
  "chem-vitamins-hormones": [
    "How do vitamins differ from hormones?",
    "Vitamins are organic micronutrients required in small quantities for normal biological functions; many serve as precursors of cofactors. Vitamins A, D, E and K are commonly classified as fat-soluble, while B-group vitamins and vitamin C are water-soluble. Hormones are signalling substances produced by cells that regulate target tissues through appropriate receptors. Hormones can be peptides, steroids or other chemical types; they are not a single structural class. Both categories have diverse functions, and neither should be treated as an interchangeable substitute for the other."
  ]
,

  "physics-atomic-model": [
    "How do hydrogen spectral lines provide evidence for quantized energy levels?",
    "Rutherford scattering shows that much of the positive charge and mass of an atom is concentrated in a small nucleus: most alpha particles undergo little deflection, while a small fraction undergo large deflections. In the Bohr model of a hydrogen-like one-electron ion, the bound-state energy is approximately En=−13.6 Z²/n² eV, where Z is nuclear charge number and n is a positive integer. A transition from a higher to a lower level emits a photon of energy Ei−Ef=hf; absorption reverses the energy transfer. Hydrogen spectral wavelengths satisfy 1/λ=RH(1/nf²−1/ni²) for emission with ni greater than nf. The Bohr model is useful for hydrogen-like spectra but is not a general description of multi-electron atoms."
  ],
  "physics-nuclear-binding": [
    "How is nuclear binding energy calculated from mass defect?",
    "A nucleus has Z protons and N neutrons; mass number A=Z+N. For a bound nucleus, mass defect Δm=Zmp+Nmn−Mnucleus. Binding energy B=Δmc² is the energy needed to separate the nucleus into free nucleons. When using neutral atomic masses consistently, one can use Z times the neutral hydrogen atom mass plus N neutron masses minus the neutral atom mass, neglecting small electron binding corrections. A mass defect of 1 u corresponds to approximately 931.5 MeV. Binding energy per nucleon B/A helps compare relative nuclear stability. Fusion of light nuclei and fission of heavy nuclei can release energy when the products have greater total binding energy. Nuclear radius is approximately R=R₀A^(1/3), with R₀ about 1.2 fm."
  ],
  "chem-amine-basicity": [
    "What determines the classification and basicity of amines?",
    "Amines are derivatives of ammonia with one, two or three hydrogens replaced by carbon groups, giving primary RNH₂, secondary R₂NH and tertiary R₃N amines. Their classification counts carbon groups directly bonded to nitrogen, not carbon neighbours of an adjacent carbon. The nitrogen lone pair can accept a proton, so amines act as Brønsted bases. Alkyl groups can increase electron density by induction, while conjugation of the lone pair with an aromatic ring generally reduces availability for protonation, as in aniline. In solution, solvation, steric effects and substituents also matter, so there is no universal basicity order for all primary, secondary and tertiary amines."
  ],
  "chem-diazonium": [
    "Why are aromatic diazonium ions useful in organic transformations?",
    "An aromatic primary amine can be represented as forming an arenediazonium ion Ar–N₂⁺ by diazotisation under appropriate controlled laboratory conditions. The diazonium group can be replaced by other groups in representative transformations; loss of stable nitrogen gas can drive substitution. In azo coupling, the diazonium ion acts as an electrophile toward a suitably activated aromatic ring, forming an Ar–N=N–Ar′ linkage. The resulting extended conjugation can contribute to visible colour. Stability depends on structure and conditions; diazonium chemistry is studied here through theoretical transformations rather than experimental preparation or handling instructions."
  ]
,

  "physics-photoelectric": [
    "How does the photoelectric effect reveal the particle nature of light?",
    "In the single-photon photoelectric model, a photon of frequency f transfers energy hf to an electron. The work function φ is the minimum energy needed to remove an electron from the material. Einstein's equation gives maximum kinetic energy Kmax=hf−φ when emission is energetically possible; threshold frequency is φ/h. A retarding potential of magnitude Vs can stop even the fastest emitted electrons, so eVs=Kmax. Increasing frequency increases maximum kinetic energy; increasing intensity at fixed frequency above threshold generally increases emission rate under ordinary unsaturated conditions, not maximum kinetic energy."
  ],
  "physics-matter-waves": [
    "How is the de Broglie wavelength of a particle calculated?",
    "A particle with momentum magnitude p has de Broglie wavelength λ=h/p. For nonrelativistic motion p=mv; with kinetic energy K=p²/(2m), λ=h/√(2mK). A particle of charge magnitude q accelerated from rest through a potential difference of magnitude V that increases its kinetic energy gains K=qV, neglecting losses. These nonrelativistic formulas require speeds much smaller than light speed. Electron diffraction provides evidence of wave-like matter behaviour."
  ],
  "chem-alcohol-phenol": [
    "How do alcohols and phenols differ in structure and acidity?",
    "Alcohols have an OH group bonded to a saturated carbon; in common primary, secondary and tertiary alcohols the OH-bearing carbon is attached to one, two or three other carbons respectively (methanol is a special case with none). Phenols have OH directly attached to an aromatic ring. Phenol is generally more acidic than ordinary aliphatic alcohols because its conjugate base is resonance-stabilised; substituents and solvent can modify acidity. Primary and secondary alcohols can undergo representative oxidation to carbonyl compounds, while ordinary tertiary alcohols resist oxidation without carbon–carbon bond cleavage."
  ],
  "chem-ether-structure": [
    "What distinguishes an ether from an alcohol?",
    "An ether contains an oxygen atom singly bonded to two carbon groups, R–O–R′. An alcohol contains an O–H bond as part of a hydroxyl group attached to saturated carbon. An acyclic saturated monoether and monohydric alcohol can share the molecular formula CₙH₂ₙ₊₂O, making them functional-group isomers when connectivity differs. Simple ethers act as hydrogen-bond acceptors but lack an O–H hydrogen-bond donor. Their intermolecular interactions and boiling points therefore differ from comparable alcohols."
  ],
  "chem-carbonyl-reactivity": [
    "Why are aldehydes and ketones susceptible to nucleophilic addition?",
    "The carbonyl C=O bond is polar; carbon is electrophilic and oxygen carries partial negative character. Nucleophilic addition forms a bond to carbonyl carbon while the π electrons move toward oxygen, followed by steps appropriate to the reaction conditions. Aldehydes are often more reactive toward representative nucleophilic addition than comparable ketones because they have less steric hindrance and typically less electron donation from carbon substituents. Aldehydes contain at least one hydrogen on carbonyl carbon; ketones have two carbon substituents. Representative reduction gives primary alcohols from aldehydes and secondary alcohols from ketones."
  ],
  "chem-carboxylic-acidity": [
    "How do substituents influence carboxylic acid strength?",
    "Carboxylic acids contain the COOH group and lose a proton to form a carboxylate ion. The negative charge is delocalised over two oxygen atoms in equivalent resonance contributors for an unsubstituted carboxylate group. Electron-withdrawing substituents generally stabilise the conjugate base and increase acidity, especially when close to the acidic group. Electron-donating substituents can have the opposite effect. In the same solvent and conditions, smaller pKa indicates a stronger acid; pKa=−log₁₀Ka."
  ]
,

  "physics-ray-optics": [
    "How do reflection and refraction determine image formation?",
    "Reflection obeys equality of incidence and reflection angles measured from the normal. Refraction at a boundary obeys n₁ sin i=n₂ sin r. Total internal reflection requires travel from higher to lower refractive index and incidence exceeding the critical angle, with sin ic=n₂/n₁. With the Cartesian sign convention and incident light travelling left to right, a thin lens obeys 1/f=1/v−1/u and transverse magnification m=v/u. Spherical mirrors instead obey 1/f=1/v+1/u and m=−v/u. Distances and focal lengths must be signed consistently."
  ],
  "physics-optical-instruments": [
    "How do optical instruments increase angular size?",
    "A simple magnifier uses a converging lens to produce a virtual enlarged view. For a relaxed eye and final image at infinity, its angular magnification is D/f, where D is the conventional near-point distance (often 25 cm). A compound microscope uses an objective to form a magnified real intermediate image and an eyepiece to magnify its angular size. An astronomical refracting telescope in normal adjustment has angular magnification magnitude fo/fe and tube length fo+fe for positive objective and eyepiece focal lengths. Its image is inverted."
  ],
  "physics-wave-optics": [
    "What determines fringe spacing in interference and diffraction?",
    "Coherent waves maintain a stable phase relationship. In Young's double-slit experiment with equal-phase sources and small angles, constructive interference occurs at path difference mλ, destructive at (m+1/2)λ and fringe spacing β=λD/d, with screen distance D much larger than slit separation d. For Fraunhofer single-slit diffraction of width a, minima satisfy a sin θ=mλ for nonzero integer m; the central maximum spans approximately 2λD/a on a distant screen in the small-angle limit. Interference redistributes intensity; it does not destroy total energy."
  ],
  "physics-polarization": [
    "What does polarization reveal about light?",
    "Polarization describes the direction or time evolution of the electric-field oscillation transverse to light propagation. An ideal linear polarizer transmits half the intensity of unpolarized incident light. For linearly polarized incident light, Malus's law gives I=I₀ cos²θ where θ is the angle between polarization and transmission axis. At Brewster incidence at a transparent nonmagnetic dielectric interface, reflected light is ideally linearly polarized perpendicular to the plane of incidence, and tan iB=n₂/n₁."
  ],
  "chem-halogen-bond": [
    "How does carbon–halogen bonding affect organic reactivity?",
    "Carbon–halogen bonds in typical haloalkanes are polar, with electron density displaced toward the more electronegative halogen. Bond strength, leaving-group ability, carbon structure, solvent and nucleophile all influence substitution rates. Aryl halides differ from haloalkanes: conjugation gives the aryl carbon–halogen bond partial double-bond character and ordinary SN1 or SN2 pathways are usually unfavourable. Some stable halogenated compounds persist in the environment; specific chlorofluorocarbons contribute to stratospheric ozone depletion after releasing chlorine radicals under ultraviolet radiation."
  ],
  "chem-substitution-mechanisms": [
    "How do SN1 and SN2 mechanisms differ?",
    "In a simple SN1 mechanism the rate-determining ionisation forms a carbocation, giving rate k[substrate]; tertiary substrates and polar protic solvents often favour this pathway when suitable. A simple SN2 mechanism is concerted backside attack with simultaneous leaving-group departure, giving rate k[substrate][nucleophile] and inversion at the reacting stereocentre. Less hindered methyl and primary substrates often favour SN2, especially with suitable nucleophiles in polar aprotic solvents. SN1 may give a mixture of stereochemical products, not necessarily exactly equal amounts; elimination and rearrangement can compete."
  ]
,

  "physics-em-spectrum": [
    "How is the electromagnetic spectrum organised?",
    "Electromagnetic waves are ordered by increasing frequency as radio, microwave, infrared, visible, ultraviolet, X-ray and gamma radiation. In vacuum all travel at speed c and obey c=fλ, so higher frequency means shorter wavelength. Photon energy increases with frequency, E=hf. Band boundaries are approximate and some naming conventions overlap; X-rays and gamma rays may also be distinguished by their origin. Representative applications include radio communication, infrared thermal imaging, visible imaging and X-ray radiography."
  ],
  "physics-em-propagation": [
    "How do electromagnetic waves propagate in vacuum?",
    "In an ideal plane electromagnetic wave in vacuum, electric field E and magnetic field B are perpendicular to each other and to the propagation direction. The fields oscillate in phase and their amplitudes satisfy E₀=cB₀. A changing electric flux contributes displacement current Id=ε₀ dΦE/dt in vacuum. Maxwell's correction makes the magnetic-field law consistent for a charging capacitor even between its plates, where no conduction current crosses the ideal gap. Electromagnetic waves transfer energy and momentum without requiring a material medium."
  ],
  "chem-alkane-conformations": [
    "Why do staggered and eclipsed ethane conformations have different energies?",
    "Conformations arise through rotation around single bonds without changing atom connectivity. A Newman projection looks along a carbon–carbon bond. In ethane the staggered arrangement has a 60° dihedral angle between the nearest front and rear C–H bonds and is lower in energy than the eclipsed arrangement, whose nearest dihedral angle is zero. Alkanes are relatively unreactive, but representative halogenation under light can proceed by radical substitution: initiation forms radicals, propagation sustains the chain and termination consumes radicals."
  ],
  "chem-alkene-alkyne": [
    "How do unsaturated hydrocarbons undergo addition reactions?",
    "Alkenes and alkynes contain carbon–carbon π bonds that can participate in addition. Hydrogenation consumes hydrogen across a multiple bond. For ordinary electrophilic HX addition to an unsymmetrical alkene, Markovnikov orientation typically places H on the carbon already bearing more H atoms, consistent with the more stable intermediate in a simple carbocation pathway. HBr with radical initiators can show the opposite orientation; this is not a general rule for all hydrogen halides. Alkynes can undergo successive additions because they contain two π bonds."
  ],
  "chem-aromaticity": [
    "Why does benzene favour substitution rather than simple addition?",
    "Benzene is planar and has a cyclic conjugated system of six delocalised π electrons. A planar cyclic fully conjugated system with 4n+2 π electrons satisfies the simple Hückel aromaticity criterion. Benzene's aromatic stabilisation helps explain why representative electrophilic aromatic substitutions replace a hydrogen and restore aromaticity. Electron-donating groups such as methyl generally direct subsequent electrophilic substitution to ortho and para positions; strongly withdrawing groups such as nitro generally direct meta. Halogens are important exceptions: deactivating yet usually ortho/para directing."
  ]
,

  "math-trig-functions": [
    "How do the unit circle and periodicity determine trigonometric values?",
    "On a unit circle the point at angle θ has coordinates (cos θ,sin θ). The sine and cosine repeat every 2π radians; tangent is their ratio, defined when cosine is nonzero, and repeats every π. Quadrant and reference angle determine the signs and magnitudes. One revolution is 2π radians or 360°."
  ],
  "math-trig-identities": [
    "How do trigonometric identities simplify expressions?",
    "The identity sin²θ+cos²θ=1 follows from the unit circle. The addition formula sin(A+B)=sin A cos B+cos A sin B and cosine addition formula lead to double-angle identities. In particular cos 2θ=1−2sin²θ=2cos²θ−1. Dividing identities is allowed only where denominators are nonzero; an algebraic simplification need not extend the original domain."
  ],
  "math-inverse-trig": [
    "Why are principal ranges needed for inverse trigonometric functions?",
    "Trigonometric functions are periodic and therefore not one-to-one on their full domains. Restrict sine to [−π/2,π/2], cosine to [0,π], and tangent to (−π/2,π/2) to define their inverses. Arcsine and arccosine take inputs from [−1,1]; arctangent accepts any real input. The inverse returns the unique angle in its principal range, not every solution of a trigonometric equation."
  ],
  "physics-induction": [
    "How does changing magnetic flux induce an emf?",
    "Magnetic flux through a planar loop in a uniform field is Φ=B A cos θ, with θ measured from the oriented area normal. Faraday's law gives induced emf ε=−N dΦ/dt for N identical turns linked by the same flux. Lenz's law fixes the sign: the induced current, if the circuit is closed, produces a magnetic effect opposing the change in flux. A moving conducting rod may develop motional emf Bℓv when field, rod and velocity are mutually perpendicular."
  ],
  "physics-ac-circuit": [
    "How are impedance and average power calculated in a series RLC circuit?",
    "For sinusoidal voltage v=Vm sin ωt, Vrms=Vm/√2; similarly Irms=Im/√2 for sinusoidal current. In a series RLC circuit XL=ωL and XC=1/(ωC). Impedance Z=√[R²+(XL−XC)²], current Irms=Vrms/Z and average power P=Vrms Irms cos φ, with cos φ=R/Z. Resonance occurs at ω₀=1/√(LC), where reactances cancel and current is maximal for fixed voltage and nonzero R."
  ],
  "physics-transformer": [
    "How do transformer turns ratios determine voltage and current?",
    "A transformer uses changing magnetic flux to induce emf in a secondary winding. For an ideal transformer with both windings linked by the same alternating flux, Vs/Vp=Ns/Np and Ip/Is=Ns/Np, using RMS magnitudes. Input and output average powers are equal in the lossless model. A step-up transformer increases voltage and reduces current for a specified transmitted power; steady DC cannot sustain transformer action."
  ],
  "chem-organic-names": [
    "How are simple organic compounds classified and named?",
    "Classify organic compounds by their carbon skeleton and functional groups, such as alcohol, aldehyde, ketone, carboxylic acid and amine. For simple IUPAC names, choose a parent chain containing the principal characteristic group and relevant multiple bonds, number it according to the applicable priority rules, name substituents with locants, and apply the appropriate suffix. An aldehyde has a terminal carbonyl carbon bonded to hydrogen; a ketone carbonyl carbon is bonded to two carbons."
  ],
  "chem-organic-isomerism": [
    "What is the difference between constitutional isomers and stereoisomers?",
    "Isomers share a molecular formula. Constitutional isomers differ in atom connectivity, including chain, position and functional-group isomerism. Stereoisomers have the same connectivity but different spatial arrangements. Restricted rotation can produce alkene geometrical isomers when each alkene carbon has two different substituents. A tetrahedral carbon with four distinct substituents can be a stereogenic centre; chirality means a structure is not superimposable on its mirror image."
  ],
  "chem-organic-electron-effects": [
    "How do electronic effects influence organic intermediate stability?",
    "Inductive effects transmit electron withdrawal or donation through sigma bonds and usually weaken with distance. Resonance describes electron delocalisation over connected orbitals; valid contributors retain atom connectivity and differ in electron arrangement. Hyperconjugation involves interaction of adjacent sigma bonds with a suitable orbital. These effects can stabilise charge or radical character, but comparisons depend on structure and conditions."
  ],
  "chem-organic-reaction-types": [
    "How are common organic reactions classified?",
    "A nucleophile donates an electron pair to form a bond; an electrophile accepts an electron pair. Substitution replaces an atom or group, addition joins groups across a multiple bond, elimination removes groups and creates a multiple bond, and rearrangement changes connectivity. Homolytic bond cleavage gives radicals; heterolytic cleavage assigns the bonding pair to one fragment. Reaction conditions and mechanisms determine which pathway is favoured."
  ]
,

  "math-data-centre": [
    "How do mean, median and mode describe data?",
    "The arithmetic mean is the sum divided by the number of observations; for frequencies it is Σfx/Σf. The median is the middle ordered observation, or mean of the two middle observations for even sample size. The mode is the most frequent value. For grouped intervals, class midpoints estimate the mean; median and mode can be estimated using within-class interpolation."
  ],
  "math-data-dispersion": [
    "How is standard deviation calculated?",
    "Population variance is the mean squared deviation from the population mean: σ²=Σ(x−μ)²/N=Σx²/N−μ². Standard deviation σ is its nonnegative square root. Mean deviation about a specified centre is the mean absolute deviation from that centre. For frequencies, weight each term by frequency. Adding a constant leaves spread unchanged; multiplying by k scales standard deviation by |k|."
  ],
  "math-probability-events": [
    "How is the probability of either of two events calculated?",
    "For events A and B, P(A∪B)=P(A)+P(B)−P(A∩B). The complement rule is P(Aᶜ)=1−P(A). Mutually exclusive events have empty intersection, while independent events satisfy P(A∩B)=P(A)P(B). For equally likely finite outcomes, probability is favourable count divided by total count."
  ],
  "math-conditional-probability": [
    "What is conditional probability and how does Bayes' rule work?",
    "Conditional probability P(A|B)=P(A∩B)/P(B) when P(B) is positive. For a partition Aᵢ of the sample space, P(B)=ΣP(B|Aᵢ)P(Aᵢ). Bayes' rule reverses conditioning: P(Aᵢ|B)=P(B|Aᵢ)P(Aᵢ)/P(B), provided the denominator is positive."
  ],
  "math-random-variable": [
    "What makes a discrete probability distribution valid?",
    "A discrete random variable assigns numerical values to outcomes. Each probability must be nonnegative and the probabilities must sum to one. Its expectation is E(X)=Σxp(x), and variance is E(X²)−[E(X)]² when finite. A binomial model for n independent Bernoulli trials with common success probability p has P(X=r)=C(n,r)pʳ(1−p)ⁿ⁻ʳ."
  ],
  "physics-magnetic-fields": [
    "How do currents produce magnetic fields?",
    "A steady current creates a magnetic field. In vacuum an ideal long straight wire gives B=μ₀I/(2πr), with circular field direction by the right-hand grip rule. At the centre of an N-turn circular coil of radius R, B=μ₀NI/(2R); an ideal long solenoid has B≈μ₀nI inside. Biot–Savart law handles current elements, and Ampère's law is especially useful with symmetry."
  ],
  "physics-magnetic-force": [
    "How does a magnetic field exert force on a moving charge?",
    "Magnetic force is F=q(v×B), magnitude |q|vB sin θ. It is perpendicular to velocity and field and does no work on the charge. For perpendicular motion in a uniform field, radius r=mv/(|q|B). A straight current segment has force I(L×B). A planar N-turn current loop has moment m=NIA and torque magnitude mB sin θ, where θ is the angle between the loop normal and field."
  ],
  "physics-magnetic-materials": [
    "How do diamagnetic, paramagnetic and ferromagnetic materials differ?",
    "Diamagnetic materials develop a weak opposing magnetisation in an applied field and have negative susceptibility. Paramagnetic materials have weak positive susceptibility from alignment of magnetic moments. Ferromagnets can have strong cooperative domain alignment, hysteresis and remanence; above their Curie temperature they lose spontaneous ferromagnetic order and usually become paramagnetic."
  ],
  "physics-meter-conversion": [
    "How is a galvanometer converted into an ammeter or voltmeter?",
    "A galvanometer with resistance G and full-scale current Ig becomes an ammeter of range I by adding a parallel shunt S=IgG/(I−Ig), for I exceeds Ig. It becomes a voltmeter of range V by adding series resistance R=V/Ig−G, provided V exceeds its original full-scale voltage. The ammeter is connected in series; voltmeter in parallel."
  ],
  "chem-organic-purification": [
    "How is a purification method selected for an organic compound?",
    "Choose separation according to physical properties. Recrystallisation exploits temperature-dependent solubility; sublimation separates a sublimable solid from nonvolatile impurities. Distillation exploits volatility differences; fractional distillation suits closer boiling liquids, reduced-pressure distillation suits high-boiling heat-sensitive liquids, and steam distillation can suit steam-volatile water-immiscible compounds. Chromatography uses differential interactions with stationary and mobile phases."
  ],
  "chem-organic-analysis": [
    "How are elemental percentages in organic compounds determined?",
    "Qualitative tests indicate which elements may be present, while quantitative analysis determines amounts. In ideal complete combustion, carbon mass equals CO₂ mass×12/44 and hydrogen mass equals water mass×2/18 using approximate molar masses. Divide each element mass by sample mass and multiply by 100 for mass percentage. For a compound known to contain only C, H and O, oxygen can be calculated by difference. Classical nitrogen, sulfur and halogen tests require appropriate laboratory controls; interpret supplied observations rather than treating one result as proof of identity."
  ]
,

  "math-vector-components": [
    "How are vectors added using components?",
    "A vector has magnitude and direction. In orthonormal Cartesian coordinates its magnitude is √(ax²+ay²+az²). Add vectors component by component; divide a nonzero vector by its magnitude for a unit vector. A planar vector of magnitude A making angle θ with the positive x-axis has components A cos θ and A sin θ."
  ],
  "math-dot-product": [
    "What is the scalar product of two vectors?",
    "The scalar product a·b=axbx+ayby+azbz=|a||b|cos θ for nonzero vectors at angle θ. It is negative for obtuse angles and zero for perpendicular directions. Signed scalar projection of a along b is a·b/|b|; vector projection is (a·b)/(b·b) times b."
  ],
  "math-cross-product": [
    "How does the vector product determine area and direction?",
    "The cross product a×b has magnitude |a||b|sin θ and direction perpendicular to both factors by the right-hand rule when nonzero. Components are (aybz−azby, azbx−axbz, axby−aybx). Its magnitude gives parallelogram area, half gives triangle area. Reversing factors reverses the normal."
  ],
  "physics-current-resistance": [
    "How are current and carrier motion related?",
    "Electric current is charge flow rate I=dQ/dt. For uniform carrier density n, charge magnitude e, area A and drift speed vd, |I|=neAvd. Conventional current is opposite to electron drift in metals. Ohmic conductors obey V=IR at fixed physical conditions; uniform wire resistance R=ρL/A."
  ],
  "physics-dc-networks": [
    "How do Kirchhoff's laws solve resistor networks?",
    "At a steady-current junction, incoming and outgoing currents balance by charge conservation. Around a closed DC loop the algebraic sum of potential changes is zero. Series resistances add; parallel conductances add. In a balanced ideal Wheatstone bridge the ratios of the two branch resistances are equal and bridge current is zero."
  ],
  "physics-electrical-power": [
    "How are terminal voltage and electrical power calculated?",
    "Power delivered to a component is P=VI; for an ohmic resistor P=I²R=V²/R. Energy at constant power is Pt. A discharging cell with emf E and internal resistance r has terminal voltage V=E−Ir; with external R, current is E/(R+r). Internal loss is I²r."
  ],
  "chem-coordination-names": [
    "How are coordination number and oxidation state determined?",
    "A coordination entity has a central metal bound to ligands through donor atoms. Coordination number counts bonded donor atoms; denticity counts donor sites of one ligand. Metal oxidation state plus ligand charges equals overall complex charge. Ligand names precede the metal in common nomenclature, with oxidation state in Roman numerals and -ate for anionic metal complexes where appropriate."
  ],
  "chem-coordination-isomers": [
    "What types of isomerism occur in coordination compounds?",
    "Structural isomers differ in connectivity: linkage uses different donor atoms and ionisation exchanges a bound ligand with a counter-ion. Stereoisomers share connectivity but differ spatially. Square-planar [MA₂B₂] admits cis/trans; octahedral [MA₃B₃] admits fac/mer. Chiral complexes have non-superimposable mirror images."
  ],
  "chem-crystal-field": [
    "How does crystal-field splitting affect magnetism?",
    "In an octahedral ligand field, d orbitals split into lower t₂g and higher e_g orbitals separated by Δo. For octahedral d⁴–d⁷, splitting relative to pairing energy determines high or low spin. Unpaired electrons produce paramagnetism; spin-only μ=√[n(n+2)] BM neglects orbital contributions. Tetrahedral splitting has reversed ordering and is generally smaller."
  ]
,
  "math-set-operations": [
    "What are the basic set operations?",
    "Union includes elements belonging to either set, intersection includes elements common to both, and difference includes elements of the first set that are not in the second. A complement is defined relative to a specified universal set."
  ],
  "physics-dimensional-check": [
    "What can dimensional analysis tell us?",
    "Every term added or equated in a physically valid equation must have the same dimensions. Dimensional consistency can reject an impossible equation, but cannot establish numerical constants or prove a physical law."
  ],
  "chem-amount-substance": [
    "How is amount of substance calculated?",
    "Amount of substance n is measured in moles. For mass m and molar mass M, n=m/M using consistent mass units. One mole contains exactly 6.02214076×10²³ specified elementary entities."
  ],
  "math-complex-plane": [
    "How is a complex number represented geometrically?",
    "The complex number z=a+ib corresponds to the point (a,b) in the complex plane. Its modulus is √(a²+b²); for nonzero z, its argument is the angle of the position vector, defined modulo 2π."
  ],
  "math-matrix-operations": [
    "When can two matrices be multiplied?",
    "The number of columns of the first matrix must equal the number of rows of the second. Each entry of the product is the dot product of a row of the first matrix with a column of the second. Matrix multiplication is generally not commutative."
  ],
  "math-determinant": [
    "What does a determinant tell us?",
    "The determinant of a square matrix is a scalar that measures signed volume scaling for the corresponding real linear transformation. A square matrix is invertible exactly when its determinant is nonzero."
  ],
  "math-counting-rule": [
    "When should the multiplication rule of counting be used?",
    "For a sequence of choices with m possibilities for the first stage and n possibilities for the second stage for each first-stage choice, there are mn outcomes. Add counts instead for mutually exclusive alternatives."
  ],
  "math-binomial-terms": [
    "What is the general term in a binomial expansion?",
    "For a nonnegative integer n, the (r+1)th term of (a+b)ⁿ is C(n,r)aⁿ⁻ʳbʳ, where r runs from 0 to n and C(n,r)=n!/[r!(n−r)!]."
  ],
  "math-arithmetic-sequences": [
    "What makes a sequence an arithmetic progression?",
    "An arithmetic progression has a constant difference d between successive terms. With first term a, its nth term is a+(n−1)d and its first n terms sum to n[2a+(n−1)d]/2."
  ],
  "math-geometric-sequences": [
    "What makes a sequence a geometric progression?",
    "A geometric progression has successive terms obtained by multiplying by a fixed ratio r. Its nth term is arⁿ⁻¹. The finite sum is a(1−rⁿ)/(1−r) for r≠1; the infinite sum converges to a/(1−r) when |r| is less than 1."
  ],
  "math-ode-classification": [
    "How are order and degree of a differential equation different?",
    "Order is the order of the highest derivative present. Degree is the power of that derivative when the equation is expressed as a polynomial in its derivatives; degree is not defined if such a polynomial representation is unavailable."
  ],
  "math-separable-ode": [
    "How is a separable differential equation solved?",
    "For dy/dx=g(x)h(y), separate variables to integrate dy/h(y)=g(x)dx wherever h(y) is nonzero. Check constant solutions h(y)=0 separately before dividing, and use any initial condition to determine the integration constant."
  ],
  "math-space-coordinates": [
    "How do you find the distance between two points in three dimensions?",
    "Subtract corresponding coordinates and take the square root of the sum of their squares: d=√[(x₂−x₁)²+(y₂−y₁)²+(z₂−z₁)²]. This is the three-dimensional Pythagorean relation."
  ],
  "math-space-lines": [
    "How is a straight line represented in three dimensions?",
    "A line through position vector a with nonzero direction vector b is r=a+tb for real t. Components of b are direction ratios; the acute angle between two unoriented lines follows from the absolute dot product of their normalised directions."
  ],
  "physics-projectile": [
    "Why is ideal projectile motion parabolic?",
    "With uniform downward gravity, negligible air resistance and nonzero horizontal velocity, horizontal displacement is linear in time while vertical displacement is quadratic. Eliminating time gives a quadratic relation between the coordinates."
  ],
  "physics-work-power": [
    "How are work and power related?",
    "Work is energy transferred by a force through displacement, W=∫F·dr. Power is the rate of doing work; instantaneous mechanical power is P=F·v."
  ],
  "physics-rotational-inertia": [
    "What is moment of inertia?",
    "Moment of inertia measures resistance to angular acceleration about a specified axis. For point masses it is I=Σmr², where r is perpendicular distance from that axis. Its value depends on mass distribution and axis choice."
  ],
  "physics-gravity-field": [
    "What is gravitational field strength?",
    "Gravitational field strength is gravitational force per unit test mass. Outside an isolated spherical mass M, its magnitude is GM/r² at distance r from the centre and its direction is toward the centre."
  ],
  "physics-elasticity": [
    "What is Young's modulus?",
    "Young's modulus is longitudinal stress divided by longitudinal strain in the linear elastic regime: Y=(F/A)/(ΔL/L). It measures stiffness in pascals, not the maximum stress a material can withstand."
  ],
  "physics-ideal-gas": [
    "What is the ideal gas equation?",
    "The ideal gas relation is pV=nRT, with absolute pressure p, volume V, amount n, gas constant R and absolute temperature T in kelvin. It models gases whose intermolecular interactions and molecular volumes can be neglected."
  ],
  "physics-shm": [
    "What defines simple harmonic motion?",
    "Simple harmonic motion has acceleration proportional to displacement from equilibrium and directed toward equilibrium: a=−ω²x. Its period is 2π/ω, independent of amplitude for an ideal linear oscillator."
  ],
  "physics-electric-potential": [
    "How are electric potential and potential energy related?",
    "Electric potential is potential energy per unit charge. A charge q moved through a potential difference ΔV has electric potential energy change ΔU=qΔV; the electrostatic field does work −ΔU."
  ],
  "physics-capacitance": [
    "What is capacitance?",
    "Capacitance is the ratio of charge magnitude on either plate to potential difference, C=Q/V, for a linear capacitor. It is measured in farads. For ideal parallel plates, C=εA/d, neglecting fringing."
  ],
  "chem-atomic-spectra": [
    "Why do atoms produce discrete emission spectra?",
    "An atom emits a photon when it transitions from a higher energy state to a lower one. The photon energy equals the difference between the levels, hν=Eupper−Elower, so discrete allowed energy differences produce characteristic spectral lines."
  ],
  "chem-lewis-bonding": [
    "What does a Lewis structure represent?",
    "A Lewis structure represents valence electrons as bonding pairs and lone pairs. It is a useful bookkeeping model for connectivity and formal charge, but does not by itself establish the three-dimensional shape or accurately describe every type of bond."
  ],
  "chem-thermo-state": [
    "What is a thermodynamic state function?",
    "A state function depends only on the state of the system, not the path used to reach it. Internal energy and enthalpy are state functions; heat and work describe energy transfer along a process and are path dependent."
  ],
  "chem-concentration": [
    "How are molarity and molality different?",
    "Molarity is moles of solute per litre of solution. Molality is moles of solute per kilogram of solvent. Molarity can change with temperature as solution volume changes, whereas molality is unchanged if the masses remain fixed."
  ],
  "chem-redox": [
    "How can oxidation and reduction be identified?",
    "Oxidation involves electron loss or an increase in oxidation number; reduction involves electron gain or a decrease in oxidation number. Balancing the electron loss and gain is essential when balancing redox reactions."
  ],
  "chem-rate-law": [
    "What does a reaction rate law describe?",
    "A rate law relates reaction rate to reactant concentrations, for example r=k[A]ᵐ[B]ⁿ. Reaction orders m and n are determined experimentally and are not generally inferred from the overall balanced equation."
  ],
  "chem-periodic-table": [
    "How are elements arranged in the modern periodic table?",
    "Elements are arranged by increasing atomic number. Periods correspond to recurring patterns of electronic structure, and elements in a group often share related valence configurations and chemical properties, with exceptions."
  ],
  "chem-periodic-trends": [
    "Why does atomic radius generally decrease across a period?",
    "Across a period, effective nuclear attraction generally increases as protons are added and electrons enter the same principal shell. Imperfect shielding means the electron cloud tends to contract, though trends can have exceptions."
  ],
  "chem-p-block": [
    "What are the p-block elements?",
    "The p-block comprises groups 13–18, with typical outer configurations ns²np¹ through ns²np⁶. Helium is placed in group 18 by its filled shell and chemical behaviour even though its configuration is 1s²."
  ],
  "chem-transition-metals": [
    "What is a transition element?",
    "A transition element has an incomplete d subshell in its atom or in a cation it can form. Transition elements often show variable oxidation states; unpaired d electrons can produce paramagnetism."
  ],
  "chem-transition-oxidants": [
    "How many electrons do permanganate and dichromate accept in acid?",
    "In acidic solution, MnO₄⁻ reduced to Mn²⁺ accepts five electrons per ion, while Cr₂O₇²⁻ reduced to two Cr³⁺ ions accepts six electrons per ion. The permanganate product and electron count depend on the reaction medium."
  ],
  "chem-inner-transition": [
    "What causes lanthanoid contraction?",
    "Lanthanoid contraction is the gradual decrease in radii of comparable lanthanoid ions across the series. Increasing nuclear charge is imperfectly shielded by added 4f electrons, so effective attraction increases and the ions generally become smaller."
  ]
};
const chapterAnswers:Record<string,AnswerPair>={

  "jm26-physics-20": [
    "What are experimental skills in physics?",
    "Experimental skills connect measured observations to physical models through instrument resolution, signed corrections, appropriate formulas, graphs and uncertainty. Interpreting reported mechanics, fluid, thermal, electrical and optical data requires checking the assumptions of each model."
  ],
  "jm26-chemistry-20": [
    "What principles are used to interpret practical chemistry observations?",
    "Practical chemistry uses stoichiometry, equilibrium, energy conservation and reaction-rate reasoning to interpret reported laboratory observations. Qualitative evidence supports identification within its limitations, while quantitative data can establish concentration, yield or enthalpy under stated assumptions."
  ]
,

  "jm26-physics-19": [
    "What are semiconductor devices?",
    "Semiconductor devices exploit controllable charge-carrier behaviour in materials and junctions. Diodes rectify current, light-sensitive and light-emitting devices convert energy, Zener diodes regulate voltage under rated conditions, and logic gates implement Boolean operations."
  ],
  "jm26-chemistry-19": [
    "What are biomolecules in chemistry?",
    "Biomolecules are chemical substances involved in living systems, including carbohydrates, proteins and nucleic acids. Their molecular structures and linkages explain many of their biological functions. Vitamins and hormones illustrate additional roles in metabolism and signalling."
  ]
,

  "jm26-physics-18": [
    "What do atomic spectra and nuclear binding reveal about matter?",
    "Atomic spectra reveal discrete electronic energy levels through photon absorption and emission. Nuclear binding energy measures how much energy is needed to separate bound nucleons and is related to mass defect by E=mc²."
  ],
  "jm26-chemistry-18": [
    "What are nitrogen-containing organic compounds studied in amine chemistry?",
    "Amines contain nitrogen bonded to carbon groups and can act as bases through their nitrogen lone pair. Aromatic primary amines can participate in diazonium transformations, including representative substitution and azo coupling reactions."
  ]
,

  "jm26-physics-17": [
    "What is the dual nature of matter and radiation?",
    "Light exhibits wave phenomena and transfers energy in photons, while matter particles can exhibit diffraction and interference. The photoelectric equation relates photon energy to emitted electrons, and de Broglie's relation connects a particle's momentum to its wavelength."
  ],
  "jm26-chemistry-17": [
    "What are oxygen-containing organic compounds?",
    "Oxygen-containing organic compounds include alcohols, phenols, ethers, aldehydes, ketones and carboxylic acids. Their connectivity and electron distribution determine characteristic interactions, acidity and reaction patterns such as carbonyl addition."
  ]
,

  "jm26-physics-16": [
    "How do ray optics and wave optics differ?",
    "Ray optics models light paths using reflection and refraction when wavelength effects are negligible. Wave optics describes interference, diffraction and polarization using phase and field behaviour. Both models apply in their appropriate regimes and explain different optical observations."
  ],
  "jm26-chemistry-16": [
    "What determines the substitution behaviour of halogen-containing organic compounds?",
    "The carbon structure, carbon–halogen bond, leaving group, nucleophile and solvent influence substitution. Simple SN1 and SN2 mechanisms have distinct rate laws and stereochemical consequences, while aryl halides are generally resistant to these ordinary pathways."
  ]
,

  "jm26-physics-15": [
    "What are electromagnetic waves?",
    "Electromagnetic waves are propagating electric and magnetic fields that can carry energy and momentum through vacuum. In an ideal vacuum plane wave the fields are transverse, mutually perpendicular and related by E₀=cB₀. The spectrum spans a broad range of frequencies."
  ],
  "jm26-chemistry-15": [
    "How are hydrocarbons classified?",
    "Hydrocarbons contain only carbon and hydrogen. Alkanes are saturated, alkenes and alkynes contain carbon–carbon multiple bonds, and aromatic hydrocarbons contain aromatic ring systems. Their bonding and electronic structure help explain representative reaction patterns."
  ]
,

  "jm26-mathematics-14": [
    "What does trigonometry study?",
    "Trigonometry relates angles to ratios and coordinates through periodic functions. Identities connect these functions, while inverse functions recover principal angles on restricted ranges. Domain restrictions are essential when simplifying expressions or solving equations."
  ],
  "jm26-physics-14": [
    "What links electromagnetic induction and alternating current?",
    "A change in magnetic flux induces an emf according to Faraday's law. Periodically varying flux can generate alternating voltage, whose circuit behaviour depends on resistance, inductance and capacitance. Transformers use mutual induction to change voltage levels."
  ],
  "jm26-chemistry-14": [
    "What is general organic chemistry?",
    "General organic chemistry explains how carbon compounds are named, how their structures differ, how electron distribution influences stability and how bonds change during reactions. These principles provide a foundation for studying specific families of organic compounds."
  ]
,

  "jm26-mathematics-13": [
    "How do statistics and probability differ?",
    "Statistics summarises observed data and its variability, while probability models uncertainty about outcomes. Measures of centre and spread describe distributions; probability rules and random variables quantify uncertain events and their numerical consequences."
  ],
  "jm26-physics-13": [
    "What connects electric current and magnetism?",
    "Moving charges and steady currents create magnetic fields, and a magnetic field exerts forces on moving charges and current-carrying conductors. These effects underlie current-loop torque and galvanometer operation, while materials differ in their magnetic response."
  ],
  "jm26-chemistry-13": [
    "How are organic compounds purified and characterised?",
    "Purification separates impurities using properties such as solubility, volatility and adsorption. Characterisation uses experimental observations, including elemental analysis, to establish composition and other properties; composition alone does not uniquely identify a molecular structure."
  ]
,

  "jm26-mathematics-12": [
    "How are scalar and vector products used in vector algebra?",
    "A scalar product measures relative direction and projection as a number, while a vector product gives an oriented normal whose magnitude measures parallelogram area. Cartesian components allow both to be calculated directly."
  ],
  "jm26-physics-12": [
    "What does current electricity study?",
    "Current electricity studies charge flow in conductors and circuits. Current, voltage and resistance describe circuit behaviour; conservation laws determine junction currents and loop voltages, and power measures energy transfer per unit time."
  ],
  "jm26-chemistry-12": [
    "What is a coordination compound?",
    "A coordination compound contains a central metal bound to ligands through donor atoms. Coordination number, ligand arrangement and oxidation state describe its structure, while ligand-field splitting helps explain colour and magnetic behaviour."
  ]
,
  "jm26-mathematics-01": [
    "What connects sets, relations and functions?",
    "Sets describe collections of objects. A relation is a set of ordered pairs, while a function assigns exactly one output in its codomain to each input in its domain."
  ],
  "jm26-mathematics-02": [
    "How are complex numbers useful in quadratic equations?",
    "Complex numbers extend the real number system using i²=−1. A quadratic with real coefficients and negative discriminant has two nonreal conjugate roots."
  ],
  "jm26-mathematics-03": [
    "How do matrices and determinants work together?",
    "Matrices represent arrays and linear transformations. Determinants of square matrices identify invertibility; a nonzero determinant of a coefficient matrix guarantees a unique solution to the corresponding square linear system."
  ],
  "jm26-mathematics-04": [
    "How do permutations differ from combinations?",
    "Permutations count ordered selections; combinations count selections without regard to order. For r distinct objects selected from n without replacement, P(n,r)=n!/(n−r)! and C(n,r)=P(n,r)/r!."
  ],
  "jm26-mathematics-05": [
    "What is the binomial theorem used for?",
    "The binomial theorem expands a nonnegative integer power of a two-term expression using binomial coefficients. It helps find a particular term or coefficient without multiplying all factors individually."
  ],
  "jm26-mathematics-06": [
    "How do arithmetic and geometric progressions differ?",
    "Arithmetic progressions add a fixed difference at each step; geometric progressions multiply by a fixed ratio. Their term and sum formulas reflect these different patterns."
  ],
  "jm26-mathematics-07": [
    "What is the relationship between limits and derivatives?",
    "A limit describes the value approached by a function. A derivative is the limit of the difference quotient, when it exists, and represents instantaneous rate of change."
  ],
  "jm26-mathematics-08": [
    "What is the difference between indefinite and definite integration?",
    "An indefinite integral represents antiderivatives with an arbitrary constant on an interval. A definite integral gives a signed accumulation between limits and can be evaluated using an antiderivative when the fundamental theorem applies."
  ],
  "jm26-mathematics-09": [
    "What is a differential equation?",
    "A differential equation relates an unknown function to one or more of its derivatives. Solving it means finding functions satisfying the relation, including any specified initial or boundary conditions."
  ],
  "jm26-mathematics-10": [
    "What is coordinate geometry?",
    "Coordinate geometry describes geometric objects using coordinates and algebraic equations. Distances, slopes, intersections and conic equations allow geometric questions to be solved algebraically."
  ],
  "jm26-mathematics-11": [
    "How does three-dimensional geometry extend plane geometry?",
    "Three-dimensional geometry uses three coordinates and vector directions. Two nonparallel lines may intersect or be skew; the scalar triple product detects coplanarity and helps calculate shortest separation."
  ],
  "jm26-physics-01": [
    "Why are units and dimensions important in physics?",
    "Units specify measurement scales, while dimensions describe the physical nature of a quantity. Consistent units and dimensions help check calculations and equations."
  ],
  "jm26-physics-02": [
    "What does kinematics describe?",
    "Kinematics describes motion using position, displacement, velocity and acceleration without specifying its causes. Constant-acceleration equations apply only when acceleration is constant over the interval considered."
  ],
  "jm26-physics-03": [
    "How does Newton's second law explain motion?",
    "In an inertial frame, the net external force equals the time rate of change of momentum. For a constant-mass object, this becomes ΣF=ma."
  ],
  "jm26-physics-04": [
    "How does net work affect kinetic energy?",
    "The work-energy theorem states that the net work on a particle equals its change in kinetic energy. Mechanical energy is conserved when the relevant nonconservative work is zero."
  ],
  "jm26-physics-05": [
    "What connects torque and rotational motion?",
    "Net torque about a fixed axis changes angular momentum. For a rigid body rotating about a fixed axis with constant moment of inertia, the axial torque is Iα."
  ],
  "jm26-physics-06": [
    "What determines gravitational force between point masses?",
    "Newtonian gravitation gives F=Gm₁m₂/r² for two point masses. The force is attractive and directed along the line joining them; the same exterior relation applies to isolated spherical bodies."
  ],
  "jm26-physics-07": [
    "What distinguishes elasticity, fluid mechanics and thermal properties?",
    "Elasticity concerns deformation under stress, fluid mechanics describes liquids and gases at rest or in motion, and thermal properties describe responses to temperature and heat transfer. Each uses models with specific assumptions."
  ],
  "jm26-physics-08": [
    "What does the first law of thermodynamics state?",
    "Energy is conserved in a thermodynamic process. With heat Q entering the system and work W done by it, the change in internal energy is ΔU=Q−W."
  ],
  "jm26-physics-09": [
    "How does kinetic theory explain gas pressure?",
    "Gas pressure arises from molecular momentum transfer during collisions with container walls. For an isotropic ideal gas, p=(1/3)ρvᵣₘₛ²."
  ],
  "jm26-physics-10": [
    "How are oscillations and waves related?",
    "An oscillation is a repeated variation about a state of equilibrium, while a wave propagates a disturbance and can transfer energy. In many mechanical waves, particles oscillate locally while the disturbance travels."
  ],
  "jm26-physics-11": [
    "What does electrostatics study?",
    "Electrostatics studies electric charges at rest and their forces, fields, potentials and stored energy. Coulomb's law describes point-charge interactions and Gauss's law relates closed-surface flux to enclosed charge."
  ],
  "jm26-chemistry-01": [
    "How does stoichiometry relate quantities in a reaction?",
    "Balanced chemical equations give mole ratios between reactants and products. Converting measured quantities to moles and identifying the limiting reactant allows theoretical product amounts to be calculated."
  ],
  "jm26-chemistry-02": [
    "What does atomic structure explain?",
    "Atomic structure describes the nucleus and electronic states of atoms. Quantised electron energies, quantum numbers and electron configurations help explain spectra and chemical behaviour."
  ],
  "jm26-chemistry-03": [
    "What determines molecular shape?",
    "Bonding and lone-pair electron domains influence molecular geometry. VSEPR predicts many main-group molecular shapes by arranging electron domains to reduce repulsion; it is a model rather than a complete theory of bonding."
  ],
  "jm26-chemistry-04": [
    "How does chemical thermodynamics describe reactions?",
    "Chemical thermodynamics relates energy, entropy and equilibrium to chemical change. At constant temperature and pressure, a negative Gibbs energy change indicates thermodynamic favourability in the specified direction, not reaction speed."
  ],
  "jm26-chemistry-05": [
    "What is a solution in chemistry?",
    "A solution is a homogeneous mixture whose components are dispersed at molecular or ionic scale. Concentration measures describe its composition, while solution models relate composition to properties under stated conditions."
  ],
  "jm26-chemistry-06": [
    "What is dynamic chemical equilibrium?",
    "Dynamic equilibrium occurs in a reversible process when forward and reverse rates are equal and macroscopic composition remains constant. The reaction quotient equals the equilibrium constant at equilibrium."
  ],
  "jm26-chemistry-07": [
    "How are redox reactions related to electrochemistry?",
    "Redox reactions involve coupled oxidation and reduction. Electrochemical cells connect these processes to electrical energy through electrode reactions, electron transfer and ionic conduction."
  ],
  "jm26-chemistry-08": [
    "What determines the rate of a chemical reaction?",
    "Reaction rate depends on the reaction mechanism, concentrations, temperature and other relevant conditions such as catalysts. Kinetics studies these rates and the laws describing them."
  ],
  "jm26-chemistry-09": [
    "What causes periodic trends in element properties?",
    "Recurring valence configurations and changes in effective nuclear charge, shielding and shell number help explain trends in atomic size, ionisation enthalpy and chemical behaviour. Individual trends may have exceptions."
  ],
  "jm26-chemistry-10": [
    "Why do p-block elements show varied chemical behaviour?",
    "Their valence electron configurations, atomic sizes, electronegativities and accessible oxidation states vary across groups and periods. First-member anomalies and the inert-pair effect help explain some important departures from simple trends."
  ],
  "jm26-chemistry-11": [
    "How do d-block and f-block elements differ?",
    "The d-block involves filling (n−1)d orbitals, while the f-block involves filling (n−2)f orbitals, with configuration exceptions. Variable oxidation states, magnetism and shielding effects explain many characteristic properties."
  ]
};
export function academicAnswer(id:string){const answer=conceptAnswers[id]||chapterAnswers[id];if(!answer)throw Error('Missing original direct answer: '+id);return {question:answer[0],answer:answer[1]};}
export function syllabusEvidence(unitId:string){
 const unit=academicReference.units.find(u=>u.id===unitId);
 const source=unit&&academicReference.sources.find(s=>s.id===unit.sourceId);
 if(!unit||!source||source.cycle!==2026||source.verification!=='paper1-pages-inspected')throw Error('Missing historical syllabus anchor: '+unitId);
 return {unitTitle:unit.title,cycle:source.cycle,pages:unit.pages.slice(),url:source.url,retrieved:source.retrieved,verification:source.verification,facultyApproved:false as const,currentCycleVerified:false as const};
}
export const solvedAnswerUnits:Record<string,string>={'q-space-skew-separation':'4 units','q-capacitor-series-energy':'600 μJ','q-transition-dichromate-electrons':'3 mol of electrons'};
